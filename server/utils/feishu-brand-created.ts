import { createHmac } from 'node:crypto'

type CreatedBrand = { id: string; ownerId: string; name: string; domain: string }

export async function sendFeishuBrandCreated(webhookUrl: string, secret: string, brand: CreatedBrand) {
  try {
    const payload = {
      msg_type: 'text',
      content: { text: `GeoHi 新增品牌\n品牌：${brand.name}\n网址：${brand.domain}\n用户 ID：${brand.ownerId}` }
    }
    let signature
    if (secret) {
      const timestamp = String(Math.floor(Date.now() / 1000))
      const sign = createHmac('sha256', `${timestamp}\n${secret}`).digest('base64')
      signature = { timestamp, sign }
    }
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, ...signature }),
      redirect: 'error',
      signal: AbortSignal.timeout(5_000)
    })
    if (!response.ok) {
      console.error('[feishu-brand-created] HTTP request failed', { brandId: brand.id, status: response.status })
      return
    }
    const result = await response.json() as { code?: number; StatusCode?: number }
    const code = result.code ?? result.StatusCode
    if (code !== 0) console.error('[feishu-brand-created] Bot rejected the message', { brandId: brand.id, code })
  } catch {
    console.error('[feishu-brand-created] Unable to send notification', { brandId: brand.id })
  }
}
