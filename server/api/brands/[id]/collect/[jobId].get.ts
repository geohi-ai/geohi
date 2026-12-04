import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const jobId = String(getRouterParam(event, 'jobId') || '')
  if (!brandId || !jobId) throw createError({ statusCode: 400, statusMessage: 'Brand and collection ids are required' })
  await requireBrandAccess(brandId, user.id)

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data collection status is not configured' })

  try {
    const capture = await $fetch<any>(`${baseUrl}/v1/captures/${encodeURIComponent(jobId)}`, {
      headers: { 'x-api-key': String(config.serviceToken) }
    })
    if (capture.query !== brandId) throw createError({ statusCode: 404, statusMessage: 'Collection not found' })
    return capture
  } catch (error: any) {
    if (error?.statusCode === 404) throw error
    throw createError({
      statusCode: error?.response?.status || 502,
      statusMessage: error?.data?.message || error?.data?.statusMessage || 'Unable to load collection status'
    })
  }
})
