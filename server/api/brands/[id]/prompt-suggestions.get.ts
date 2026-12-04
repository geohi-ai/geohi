import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = String(config.geoDataPromptSuggestionsPath || '/v1/brands/{brandId}/prompt-suggestions')
    .replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data prompt suggestions are not configured' })

  try {
    return await $fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'x-api-key': String(config.serviceToken) }
    })
  } catch (error: any) {
    throw createError({
      statusCode: error?.response?.status || 502,
      statusMessage: error?.data?.error || error?.data?.message || error?.data?.statusMessage || 'Unable to generate brand prompt suggestions'
    })
  }
})
