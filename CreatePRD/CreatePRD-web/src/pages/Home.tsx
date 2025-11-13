import { useState } from 'react'
import { Card, Input, Typography, Form, DatePicker, Button, message } from 'antd'
import { generateDoc, API_BASE } from '../api/client'
import { useForm, useFieldArray, useWatch, Controller, type Control, type UseFormSetValue, type UseFormGetValues } from 'react-hook-form'

type FormValues = {
  documentTitle: string
  currentDate: string
  requirementBackground: string
  requirementPurpose: string
  features: { name: string; description: string; prerequisites: string; steps: { text: string; images: string[] }[]; ioInput: string; ioOutput: string }[]
}

/**
 * 组件：首页基本信息录入表单
 */
/**
 * 组件：首页基本信息与功能性需求录入
 */
export default function Home() {
  const { setValue, control, getValues } = useForm<FormValues>({
    defaultValues: {
      documentTitle: '',
      currentDate: '',
      requirementBackground: '',
      requirementPurpose: '',
      features: [
        { name: '', description: '', prerequisites: '', steps: [{ text: '', images: [] }], ioInput: '', ioOutput: '' },
      ],
    },
  })

  const [submitting, setSubmitting] = useState(false)

  /**
   * 提交生成处理：收集表单数据，调用后端生成接口并触发下载
   */
  async function handleGenerate() {
    try {
      setSubmitting(true)
      const values = getValues()
      const result = await generateDoc(values as unknown)
      if (!result?.ok || !result?.url) {
        message.error('生成失败，请检查模板文件是否存在')
        return
      }
      const downloadUrl = `${API_BASE}${result.url}`
      window.open(downloadUrl, '_blank')
      message.success('文档生成成功，正在打开下载链接')
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message : '生成接口调用失败'
      message.error(errMsg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ width: '100%' }}>
      <Card className="card-elevated fade-in" style={{ width: '100%' }}>
        <Typography.Title level={4} style={{ textAlign: 'center' }}>基本信息</Typography.Title>
        <Form
          layout="horizontal"
          labelCol={{ flex: '120px' }}
          wrapperCol={{ flex: 'auto' }}
          colon={false}
          style={{ width: '100%' }}
          size="large"
        >
          <Form.Item label="文档名称">
            <Controller
              control={control}
              name="documentTitle"
              render={({ field }) => (
                <Input allowClear placeholder="请输入文档名称" {...field} />
              )}
            />
          </Form.Item>
          <Form.Item label="创建时间">
            <DatePicker
              allowClear
              placeholder="请选择日期"
              format="YYYY-MM-DD"
              style={{ width: '100%' }}
              onChange={(_, dateString) => setValue('currentDate', dateString as string)}
            />
          </Form.Item>
          <Form.Item label="需求背景">
            <Controller
              control={control}
              name="requirementBackground"
              render={({ field }) => (
                <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} placeholder="请输入需求背景" {...field} />
              )}
            />
          </Form.Item>
          <Form.Item label="需求目的">
            <Controller
              control={control}
              name="requirementPurpose"
              render={({ field }) => (
                <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} placeholder="请输入需求目的" {...field} />
              )}
            />
          </Form.Item>
        </Form>
      </Card>
      <Card className="card-elevated fade-in" style={{ width: '100%', marginTop: 16 }}>
        <Typography.Title level={4} style={{ textAlign: 'center' }}>功能性需求</Typography.Title>
        <FeaturesEditor control={control} setValue={setValue} getValues={getValues} />
      </Card>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
        <Button type="primary" size="large" loading={submitting} onClick={handleGenerate}>
          提交生成 PRD 文档
        </Button>
      </div>
    </div>
  )
}

/**
 * 组件：功能性需求编辑器（支持多条需求 + 每条多步骤）
 */
function FeaturesEditor({ control, setValue, getValues }: { control: Control<FormValues>; setValue: UseFormSetValue<FormValues>; getValues: UseFormGetValues<FormValues> }) {
  const featuresArray = useFieldArray<FormValues>({ control, name: 'features' })
  return (
    <div>
      {featuresArray.fields.map((field, idx) => (
        <Card key={field.id} style={{ marginBottom: 12 }}>
          <Form layout="horizontal" labelCol={{ flex: '120px' }} wrapperCol={{ flex: 'auto' }} colon={false} size="large">
            <Form.Item label="需求标题">
              <Controller
                control={control}
                name={`features.${idx}.name` as const}
                render={({ field }) => (
                  <Input placeholder="请输入需求标题" {...field} />
                )}
              />
            </Form.Item>
            <Form.Item label="需求描述">
              <Controller
                control={control}
                name={`features.${idx}.description` as const}
                render={({ field }) => (
                  <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} placeholder="请输入需求描述" {...field} />
                )}
              />
            </Form.Item>
            <Form.Item label="前置条件">
              <Controller
                control={control}
                name={`features.${idx}.prerequisites` as const}
                render={({ field }) => (
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} placeholder="请输入前置条件" {...field} />
                )}
              />
            </Form.Item>
            <Form.Item label="执行步骤">
              <FeatureStepsEditor control={control} featureIdx={idx} setValue={setValue} getValues={getValues} />
            </Form.Item>
            <Form.Item label="输入">
              <Controller
                control={control}
                name={`features.${idx}.ioInput` as const}
                render={({ field }) => (
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} placeholder="请输入输入" {...field} />
                )}
              />
            </Form.Item>
            <Form.Item label="输出">
              <Controller
                control={control}
                name={`features.${idx}.ioOutput` as const}
                render={({ field }) => (
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} placeholder="请输入输出" {...field} />
                )}
              />
            </Form.Item>
            <Form.Item>
              <Button danger onClick={() => featuresArray.remove(idx)}>删除该需求</Button>
            </Form.Item>
          </Form>
        </Card>
      ))}
      <Button type="dashed" onClick={() => featuresArray.append({ name: '', description: '', prerequisites: '', steps: [{ text: '', images: [] }], ioInput: '', ioOutput: '' })}>新增功能性需求</Button>
    </div>
  )
}

/**
 * 组件：功能性需求步骤编辑器（步骤数组）
 */
function FeatureStepsEditor({ control, featureIdx, setValue, getValues }: { control: Control<FormValues>; featureIdx: number; setValue: UseFormSetValue<FormValues>; getValues: UseFormGetValues<FormValues> }) {
  const stepsArray = useFieldArray<FormValues>({ control, name: `features.${featureIdx}.steps` as const })
  return (
    <div>
      {stepsArray.fields.map((field, sIdx) => (
        <div key={field.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, marginBottom: 12 }}>
          <div>
            <Controller
              control={control}
              name={`features.${featureIdx}.steps.${sIdx}.text` as const}
              render={({ field }) => (
                <Input.TextArea
                  autoSize={{ minRows: 2, maxRows: 6 }}
                  placeholder={`步骤${sIdx + 1}`}
                  onPaste={(e) => {
                    const items = Array.from(e.clipboardData?.items || [])
                    const imageItems = items.filter((i) => i.kind === 'file' && i.type.startsWith('image/'))
                    if (imageItems.length) {
                      Promise.all(
                        imageItems.map(
                          (i) =>
                            new Promise<string>((resolve, reject) => {
                              const f = i.getAsFile()
                              if (!f) return resolve('')
                              const reader = new FileReader()
                              reader.onload = () => resolve(reader.result as string)
                              reader.onerror = reject
                              reader.readAsDataURL(f)
                            }),
                        ),
                      ).then((b64s) => {
                        const prev = getValues(`features.${featureIdx}.steps.${sIdx}.images` as const) || []
                        const next = [...prev, ...b64s.filter(Boolean)]
                        setValue(`features.${featureIdx}.steps.${sIdx}.images` as const, next.slice(0, 8))
                      })
                    }
                  }}
                  {...field}
                />
              )}
            />
            <StepImages control={control} featureIdx={featureIdx} stepIdx={sIdx} setValue={setValue} />
          </div>
          <div>
            <Button danger onClick={() => stepsArray.remove(sIdx)}>删除</Button>
          </div>
        </div>
      ))}
      <Button onClick={() => stepsArray.append({ text: '', images: [] })}>新增步骤</Button>
    </div>
  )
}

function StepImages({ control, featureIdx, stepIdx, setValue }: { control: Control<FormValues>; featureIdx: number; stepIdx: number; setValue: UseFormSetValue<FormValues> }) {
  const images: string[] = useWatch({ control, name: `features.${featureIdx}.steps.${stepIdx}.images` as const }) || []
  return (
    <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {images.map((url, i) => (
        <div key={`${featureIdx}-${stepIdx}-${i}`} style={{ position: 'relative', width: 96, height: 96, borderRadius: 8, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.12)' }}>
          <img src={url} alt={`step-${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <Button size="small" danger style={{ position: 'absolute', top: 4, right: 4 }} onClick={() => {
            const next = images.filter((_, idx) => idx !== i)
            setValue(`features.${featureIdx}.steps.${stepIdx}.images` as const, next)
          }}>删除</Button>
        </div>
      ))}
    </div>
  )
}
