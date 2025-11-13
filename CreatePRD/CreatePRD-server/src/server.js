import fs from 'fs'
import path from 'path'
import express from 'express'
import cors from 'cors'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import ImageModule from 'docxtemplater-image-module-free'
import sizeOf from 'image-size'

const app = express()
app.use(cors({ origin: (origin, callback) => callback(null, true) }))
app.use(express.json({ limit: '20mb' }))

// 静态文件：输出的文档对外可下载
const OUTPUT_DIR = path.resolve(process.cwd(), 'generated')
fs.mkdirSync(OUTPUT_DIR, { recursive: true })
app.use('/generated', express.static(OUTPUT_DIR))

/**
 * 根据输入生成安全文件名
 */
function safeFilename(name) {
  return String(name || 'PRD').replace(/[^\u4e00-\u9fa5\w\-]+/g, '-').slice(0, 60)
}

/**
 * 定位 docx 模板文件路径
 */
function resolveTemplatePath() {
  const candidates = [
    // 当前服务目录下的 templates
    path.resolve(process.cwd(), 'templates', 'prd-template.docx'),
    // 上级目录（CreatePRD）下的 templates
    path.resolve(process.cwd(), '..', 'templates', 'prd-template.docx'),
    // 上上级目录（仓库根）下的 templates
    path.resolve(process.cwd(), '..', '..', 'templates', 'prd-template.docx'),
    // 兼容中文文件名：仓库根下的 prd文档模板.docx
    path.resolve(process.cwd(), '..', '..', 'prd文档模板.docx'),
    // 兼容中文文件名：服务目录下
    path.resolve(process.cwd(), 'prd文档模板.docx'),
    // 兼容中文文件名：CreatePRD 下
    path.resolve(process.cwd(), '..', 'prd文档模板.docx'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  return null
}

/**
 * 提取模板中的占位标签（通过解析 document.xml 的 w:t 文本）
 */
function extractTemplateTags(docxBinary) {
  try {
    const zip = new PizZip(docxBinary)
    const docXml = zip.file('word/document.xml')?.asText() || ''
    const texts = []
    const re = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g
    let m
    while ((m = re.exec(docXml))) {
      texts.push(m[1])
    }
    const fullText = texts.join('')
    const tagMatches = fullText.match(/\{[^}]+\}/g) || []
    const uniq = Array.from(new Set(tagMatches))
    return uniq
  } catch {
    return []
  }
}

// 接口：生成 PRD 文档
/**
 * 生成 PRD 文档接口：接收 JSON，渲染 docx 模板并返回下载地址
 */
app.post('/docs/generate', async (req, res) => {
  try {
    const payload = req.body || {}
    const templatePath = resolveTemplatePath()
    if (!templatePath) {
      return res.status(400).json({
        ok: false,
        message: '未找到模板文件，请在项目下放置 templates/prd-template.docx',
        expectedPaths: [
          'CreatePRD/CreatePRD-server/templates/prd-template.docx',
          'CreatePRD/templates/prd-template.docx',
          'templates/prd-template.docx',
          '仓库根目录/prd文档模板.docx',
        ],
      })
    }

  const content = fs.readFileSync(templatePath, 'binary')
  const zip = new PizZip(content)
    const imageModule = new ImageModule({
      getImage: (tagValue) => {
        if (!tagValue) return Buffer.from('')
        const base64 = String(tagValue)
        const data = base64.includes(',') ? base64.split(',')[1] : base64
        return Buffer.from(data, 'base64')
      },
      getSize: (imgBuffer) => {
        try {
          const dim = sizeOf(imgBuffer)
          const pxToCm = (px) => Math.min(14, (px * 2.54) / 96)
          const w = pxToCm(dim.width || 400)
          const h = pxToCm(dim.height || 300)
          return [w, h]
        } catch {
          return [10, 6]
        }
      },
    })
    const doc = new Docxtemplater(zip, {
      modules: [imageModule],
      errorLogging: true,
      nullGetter: () => '',
    })

    // 映射数据到模板所需结构
    const data = {
      documentTitle: payload.documentTitle || '',
      currentDate: payload.currentDate || '',
      requirementBackground: payload.requirementBackground || '',
      requirementPurpose: payload.requirementPurpose || '',
      features: (payload.features || []).map((f) => ({
        name: f.name || '',
        description: f.description || '',
        prerequisites: f.prerequisites || '',
        steps: (f.steps || []).map((s) => ({ text: s.text || '', images: s.images || [] })),
        ioInput: f.ioInput || '',
        ioOutput: f.ioOutput || '',
      })),
    }

    doc.setData(data)
    doc.render()

    /**
     * XML 转义工具：确保插入的纯文本不会破坏 XML
     */
    function xmlEscape(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')
    }

    /**
     * 构建“3 功能性需求”章节 XML，使用 Heading1/2/3 样式以支持目录
     */
    function buildFeaturesXml(features) {
      if (!Array.isArray(features) || features.length === 0) return ''
      const lines = []
      const heading = (level, text) => `\n<w:p><w:pPr><w:pStyle w:val="Heading${level}"/></w:pPr><w:r><w:t>${xmlEscape(text)}</w:t></w:r></w:p>`
      const bodyP = (text) => `\n<w:p><w:r><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`
      // 一级章节标题（用于 TOC）
      lines.push(heading(1, '3 功能性需求'))
      features.forEach((f, i) => {
        const idx = i + 1
        // 二级标题：需求标题（3.x）
        lines.push(heading(2, `3.${idx} ${xmlEscape(f.name || '')}`))
        // 三级标题及正文：需求描述
        lines.push(heading(3, `3.${idx}.1 需求描述`))
        lines.push(bodyP(f.description || ''))
        // 三级标题及正文：前置条件
        lines.push(heading(3, `3.${idx}.2 前置条件`))
        lines.push(bodyP(f.prerequisites || ''))
        // 三级标题及正文：执行步骤
        lines.push(heading(3, `3.${idx}.3 执行步骤`))
        const steps = Array.isArray(f.steps) ? f.steps : []
        steps.forEach((s, si) => {
          lines.push(bodyP(`${si + 1}. ${s.text || ''}`))
          const imgs = Array.isArray(s.images) ? s.images : []
          if (imgs.length > 0) {
            lines.push(bodyP(`(此步骤包含 ${imgs.length} 张图片，已在文档附件或后续位置处理)`))
          }
        })
        // 三级标题及正文：输入输出
        lines.push(heading(3, `3.${idx}.4 输入输出`))
        lines.push(bodyP(`输入：${f.ioInput || ''}`))
        lines.push(bodyP(`输出：${f.ioOutput || ''}`))
      })
      return lines.join('')
    }

    /**
     * 将功能性需求 XML 插入到 <w:sectPr> 之前，保持文档结构有效
     */
    function appendFeaturesToDocument(zipInst, featuresXml) {
      if (!featuresXml) return
      const docXmlPath = 'word/document.xml'
      const docXml = zipInst.file(docXmlPath)?.asText() || ''
      const sectIndex = docXml.lastIndexOf('<w:sectPr')
      let insertIndex = -1
      if (sectIndex !== -1) {
        insertIndex = sectIndex
      } else {
        insertIndex = docXml.lastIndexOf('</w:body>')
      }
      if (insertIndex === -1) return
      const nextXml = docXml.slice(0, insertIndex) + featuresXml + docXml.slice(insertIndex)
      zipInst.file(docXmlPath, nextXml)
    }

    /**
     * 启用 Word 在打开时自动更新目录（settings.xml 中的 updateFields）
     */
    function enableUpdateFields(zipInst) {
      const settingsPath = 'word/settings.xml'
      let settingsXml = zipInst.file(settingsPath)?.asText() || ''
      if (!settingsXml) {
        settingsXml = '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/></w:settings>'
        zipInst.file(settingsPath, settingsXml)
        const ctPath = '[Content_Types].xml'
        const ctXml = zipInst.file(ctPath)?.asText() || ''
        if (ctXml && !ctXml.includes('/word/settings.xml')) {
          const insertPos = ctXml.lastIndexOf('</Types>')
          const override = '\n  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>'
          const nextCt = insertPos !== -1 ? ctXml.slice(0, insertPos) + override + ctXml.slice(insertPos) : ctXml + override
          zipInst.file(ctPath, nextCt)
        }
        return
      }
      if (!settingsXml.includes('<w:updateFields')) {
        const insertPos = settingsXml.lastIndexOf('</w:settings>')
        const updateNode = '\n  <w:updateFields w:val="true"/>'
        const nextSettings = insertPos !== -1 ? settingsXml.slice(0, insertPos) + updateNode + settingsXml.slice(insertPos) : settingsXml + updateNode
        zipInst.file(settingsPath, nextSettings)
      }
    }

    const renderedZip = doc.getZip()
    const featuresXml = buildFeaturesXml(data.features)
    appendFeaturesToDocument(renderedZip, featuresXml)
    enableUpdateFields(renderedZip)

    const buffer = renderedZip.generate({ type: 'nodebuffer' })
    const filename = `${safeFilename(payload.documentTitle)}-${Date.now()}.docx`
    const filePath = path.join(OUTPUT_DIR, filename)
    fs.writeFileSync(filePath, buffer)

    return res.json({ ok: true, url: `/generated/${filename}` })
  } catch (err) {
    let detail = String(err && err.message ? err.message : err)
    let explanations = []
    if (err && err.properties && Array.isArray(err.properties.errors)) {
      explanations = err.properties.errors.map((e) => e.explanation || e.stack || e.message || String(e))
      detail = explanations.join('\n') || detail
    }
    console.error(detail)
    return res.status(500).json({ ok: false, message: '文档生成失败', error: detail })
  }
})

// 模板调试：列出模板中的占位标签
app.get('/docs/inspect', (req, res) => {
  const templatePath = resolveTemplatePath()
  if (!templatePath) {
    return res.status(400).json({ ok: false, message: '未找到模板文件' })
  }
  const content = fs.readFileSync(templatePath)
  const tags = extractTemplateTags(content)
  return res.json({ ok: true, path: templatePath, tags, expectedKeys: ['documentTitle','currentDate','requirementBackground','requirementPurpose','features','name','description','prerequisites','steps','text','images','image','ioInput','ioOutput'] })
})

// 健康检查
app.get('/health', (req, res) => res.json({ ok: true }))

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000
app.listen(PORT, () => {
  console.log(`PRD server running at http://localhost:${PORT}`)
})
