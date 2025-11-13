/**
 * 获取后端 API 基地址（支持 Vite 环境变量），默认端口为 3001
 */
export const API_BASE: string = import.meta.env.VITE_API_BASE || 'http://localhost:3001'

/**
 * 生成 PRD 文档：调用后端接口并返回结果
 */
export async function generateDoc(payload: unknown) {
  const res = await fetch(`${API_BASE}/docs/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({ ok: false, message: '接口响应解析失败' }))
  if (!res.ok) {
    const msg = typeof data?.message === 'string' ? data.message : '生成接口调用失败'
    throw new Error(msg)
  }
  return data
}
