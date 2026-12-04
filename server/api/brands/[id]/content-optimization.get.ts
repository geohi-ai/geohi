import { createError, getQuery, getRouterParam } from 'h3'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { geoDataProxyError } from '../../../utils/geo-data-proxy-error'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = String(config.geoDataContentOptimizationPath || '/v1/brands/{brandId}/content-optimization').replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data content optimization is not configured' })

  try {
    const query = getQuery(event)
    return await $fetch(`${baseUrl}${path}`, {
      headers: { 'x-api-key': String(config.serviceToken) },
      query: {
        page: query.page,
        pageSize: query.pageSize,
        locale: query.locale
      }
    })
  } catch (error: any) {
    throw geoDataProxyError(error, 'Unable to load content drafts')
  }
})
