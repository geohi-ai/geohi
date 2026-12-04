import { createError, getRouterParam, readBody } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { geoDataProxyError } from '../../../../utils/geo-data-proxy-error'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const draftId = String(getRouterParam(event, 'draftId') || '')
  if (!brandId || !draftId) throw createError({ statusCode: 400, statusMessage: 'Brand and draft ids are required' })
  await requireBrandAccess(brandId, user.id)
  const body = await readBody<{ content?: unknown }>(event)
  if (typeof body?.content !== 'string') throw createError({ statusCode: 400, statusMessage: 'Draft content is required' })
  if (body.content.length > 100_000) throw createError({ statusCode: 400, statusMessage: 'Article content exceeds the 100,000 character limit' })

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = `${String(config.geoDataContentOptimizationPath || '/v1/brands/{brandId}/content-optimization').replace('{brandId}', encodeURIComponent(brandId))}/${encodeURIComponent(draftId)}`
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data content optimization is not configured' })
  try {
    return await $fetch(`${baseUrl}${path}`, { method: 'PATCH', headers: { 'x-api-key': String(config.serviceToken) }, body: { brandId, content: body.content } })
  } catch (error: any) {
    throw geoDataProxyError(error, 'Unable to save the content draft')
  }
})
