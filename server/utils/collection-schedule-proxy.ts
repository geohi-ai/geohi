import { createError, getRouterParam, readBody, sendNoContent, setResponseStatus, type H3Event } from 'h3'
import { requireUser } from './require-user'
import { requireBrandAccess } from './brand-access'
import { requireAllowedChannels } from './channel-access'
import { geoDataProxyError } from './geo-data-proxy-error'
import { db } from './db'
import { user } from '../db/schema'
import { eq } from 'drizzle-orm'
import { isAdminUser } from './admin'

export async function proxyCollectionSchedule(event: H3Event, method: 'GET' | 'POST' | 'PATCH' | 'DELETE') {
  const user = await requireUser(event)
  const brandId = getRouterParam(event, 'id')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const isSuperAdmin = await isAdminUser(user.id)
  await requireBrandAccess(brandId, isSuperAdmin ? undefined : user.id)

  const scheduleId = getRouterParam(event, 'scheduleId')
  const isItem = method === 'PATCH' || method === 'DELETE'
  if (isItem && (!scheduleId || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(scheduleId))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid collection schedule id' })
  }

  const body = method === 'POST' || method === 'PATCH' ? await readBody(event) : undefined
  if (method === 'POST') {
    const targetUserId = typeof body?.targetUserId === 'string' ? body.targetUserId.trim() : ''
    const providers = body?.providerIds
    if (!Array.isArray(providers) || !providers.length || providers.some((id) => typeof id !== 'string') || new Set(providers).size !== providers.length) {
      throw createError({ statusCode: 400, statusMessage: 'Select one or more valid, unique collection channels' })
    }
    requireAllowedChannels(providers)
    const brandAccess = await requireBrandAccess(brandId)
    if (isSuperAdmin) {
      if (!targetUserId) throw createError({ statusCode: 400, statusMessage: 'Select a customer user and brand' })
      if (targetUserId !== brandAccess.item.ownerId) throw createError({ statusCode: 400, statusMessage: 'The selected brand does not belong to the selected customer user' })
    }
    const [owner] = await db.select({ plan: user.plan }).from(user).where(eq(user.id, brandAccess.item.ownerId))
    const plan = String(owner?.plan || 'free').toLowerCase()
    body.frequency = ['growth', 'scale', 'enterprise'].includes(plan) ? 'daily' : plan === 'starter' ? 'weekly' : 'monthly'
    body.memberId = ''
    delete body.targetUserId
  }

  const config = useRuntimeConfig(event)
  const baseUrl = String(config.geoDataUrl || '').replace(/\/+$/, '')
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data collection schedules are not configured' })
  const path = `/v1/projects/${encodeURIComponent(brandId)}/collection-schedules`
  try {
    const response = await $fetch.raw(`${baseUrl}${path}${scheduleId ? `/${encodeURIComponent(scheduleId)}` : ''}`, {
      method,
      headers: { 'X-Api-Key': String(config.serviceToken) },
      body,
      retry: 0,
      timeout: 10000
    })
    if (response.status === 204) return sendNoContent(event)
    setResponseStatus(event, response.status)
    return response._data
  } catch (error) {
    throw geoDataProxyError(error, 'Unable to access collection schedules')
  }
}
