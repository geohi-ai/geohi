import { createError, getRouterParam, readBody } from 'h3'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { generateLlmsTxt, productTypes, publicUrl, readProductPage, type ProductType } from '../../../utils/llms-txt'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = String(getRouterParam(event, 'id') || '')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const { item } = await requireBrandAccess(id, user.id); const body = await readBody<{ url?: string; type?: string }>(event); const type = body?.type || 'saas'
  if (!Object.hasOwn(productTypes, type)) throw createError({ statusCode: 400, statusMessage: 'Select a supported product type' })
  let url: URL
  try { url = publicUrl(String(body?.url || item.domain)) } catch { throw createError({ statusCode: 400, statusMessage: 'Enter a public HTTP or HTTPS product URL' }) }
  try { const page = await readProductPage(url.href); return { brandId: id, url: page.url.href, type, ...generateLlmsTxt(page.html, page.url, type as ProductType) } } catch { throw createError({ statusCode: 422, statusMessage: 'Unable to read product content. Use a public server-rendered HTML page under 1 MB.' }) }
})
