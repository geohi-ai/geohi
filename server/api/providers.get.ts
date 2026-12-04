import { createError } from 'h3'
import { requireUser } from '../utils/require-user'
import { getAllowedChannels } from '../utils/channel-access'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const serviceToken = String(config.serviceToken || '')
  if (!baseUrl || !serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data providers are not configured' })
  try {
    const result = await $fetch<any>(`${baseUrl}/v1/providers`, { headers: { 'x-api-key': serviceToken } })
    const allowed = new Set(getAllowedChannels())
    return { ...result, providers: Object.fromEntries(Object.entries(result.providers || {}).filter(([id]) => allowed.has(id))) }
  } catch (error: any) {
    throw createError({ statusCode: error?.response?.status || 502, statusMessage: error?.data?.message || error?.data?.statusMessage || 'Unable to load collection channels' })
  }
})
