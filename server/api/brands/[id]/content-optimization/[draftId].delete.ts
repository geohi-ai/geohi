import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { geoDataProxyError } from '../../../../utils/geo-data-proxy-error'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const draftId = String(getRouterParam(event, 'draftId') || '')
  if (!brandId || !draftId) throw createError({ statusCode: 400, statusMessage: 'Brand and draft ids are required' })
  await requireBrandAccess(brandId, user.id)

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = `${String(config.geoDataContentOptimizationPath || '/v1/brands/{brandId}/content-optimization').replace('{brandId}', encodeURIComponent(brandId))}/${encodeURIComponent(draftId)}`
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data content optimization is not configured' })
  try {
    await $fetch(`${baseUrl}${path}`, { method: 'DELETE', headers: { 'x-api-key': String(config.serviceToken) } })
    return { success: true }
  } catch (error: any) {
    throw geoDataProxyError(error, 'Unable to delete the content draft')
  }
})
