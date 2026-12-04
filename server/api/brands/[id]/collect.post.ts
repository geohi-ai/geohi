import { createError, getRouterParam, readBody } from 'h3'
import { and, eq } from 'drizzle-orm'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { prompt } from '../../../db/schema'
import { collectionProviderIds } from '../../../../shared/utils/providers'
import { requireAllowedChannels } from '../../../utils/channel-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const body = await readBody<{ promptIds?: string[]; providers?: string[]; mode?: string }>(event)
  const requestedPromptIds = Array.isArray(body?.promptIds) ? [...new Set(body.promptIds.map(String).filter(Boolean))] : undefined
  const allowedProviders = new Set(collectionProviderIds)
  const providers = body?.providers
  if (!Array.isArray(providers) || !providers.length || providers.some((provider) => !allowedProviders.has(provider)) || new Set(providers).size !== providers.length) {
    throw createError({ statusCode: 400, statusMessage: 'Select one or more valid, unique collection channels' })
  }
  requireAllowedChannels(providers)
  const active = await db.select({ id: prompt.id }).from(prompt).where(and(eq(prompt.brandId, brandId), eq(prompt.isActive, true)))
  const allowed = new Set(active.map((item) => item.id))
  const promptIds = requestedPromptIds ?? active.map((item) => item.id)
  if (!promptIds.length) throw createError({ statusCode: 400, statusMessage: 'Select one or more tracked prompts before starting a collection' })
  const invalid = promptIds.some((id) => !allowed.has(id))
  if (invalid) throw createError({ statusCode: 400, statusMessage: 'One or more prompts are not currently tracked' })

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = String(config.geoDataTriggerPath || '/v1/brands/{brandId}/collect').replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data trigger is not configured' })
  try {
    const result = await $fetch<any>(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'x-api-key': String(config.serviceToken) },
      body: { brandId, promptIds, providers, mode: body?.mode || 'full' }
    })
    return { success: true, brandId, ...result }
  } catch (error: any) {
    throw createError({ statusCode: error?.response?.status || 502, statusMessage: error?.data?.message || error?.data?.statusMessage || 'Unable to trigger geohi-data collection' })
  }
})
