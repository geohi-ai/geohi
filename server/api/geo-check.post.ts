import { createError, readBody } from 'h3'
import { requireUser } from '../utils/require-user'
import { checkGeoSite } from '../utils/geo-check'
import { publicUrl } from '../utils/llms-txt'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const body = await readBody<{ url?: string }>(event)
  let url: URL
  try { url = publicUrl(String(body?.url || '')) } catch { throw createError({ statusCode: 400, statusMessage: '请输入公开的 HTTP 或 HTTPS 品牌站点地址' }) }
  try { return await checkGeoSite(url.href) } catch { throw createError({ statusCode: 422, statusMessage: '无法读取该站点。请确认地址可公开访问，并返回不超过 1 MB 的 HTML 页面。' }) }
})
