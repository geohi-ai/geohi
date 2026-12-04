import { createError, getRouterParam, readBody } from 'h3'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const body = await readBody<{ websites?: unknown; analyzeWebsites?: unknown }>(event)
  const websites = Array.isArray(body?.websites) ? [...new Set(body.websites.map((value) => String(value).trim()).filter(Boolean))] : []
  if (websites.length > 20) throw createError({ statusCode: 400, statusMessage: 'A maximum of 20 competitor websites is allowed' })
  for (const website of websites) {
    try {
      const url = new URL(website)
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) throw new Error('invalid')
    } catch {
      throw createError({ statusCode: 400, statusMessage: `Invalid competitor website: ${website}` })
    }
  }

  const analyzeWebsites = body?.analyzeWebsites
  if (analyzeWebsites !== undefined && (!Array.isArray(analyzeWebsites) || analyzeWebsites.some((url) => typeof url !== 'string' || !websites.includes(url)))) {
    throw createError({ statusCode: 400, statusMessage: 'Analysis targets must be registered websites' })
  }

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = String(config.geoDataCompetitorMonitorPath || '/v1/brands/{brandId}/competitor-monitor').replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data competitor monitoring is not configured' })

  try {
    // Older data services reanalyze every URL and would ignore explicit targets.
    if (analyzeWebsites !== undefined) {
      const capability = await $fetch.raw(`${baseUrl}${path}`, { headers: { 'x-api-key': String(config.serviceToken) } })
      if (capability.headers.get('x-competitor-monitor-incremental') !== '1') {
        throw createError({ statusCode: 503, statusMessage: 'Competitor monitoring requires the incremental-analysis update in geohi-data' })
      }
    }
    return await $fetch(`${baseUrl}${path}`, { method: 'POST', headers: { 'x-api-key': String(config.serviceToken) }, body: { brandId, websites, ...(analyzeWebsites !== undefined ? { analyzeWebsites } : {}) } })
  } catch (error: any) {
    throw createError({ statusCode: error?.response?.status || error?.statusCode || 502, statusMessage: error?.data?.error || error?.data?.message || error?.data?.statusMessage || error?.statusMessage || 'Unable to update competitor monitoring websites' })
  }
})
