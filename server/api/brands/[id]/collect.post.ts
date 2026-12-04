import { createError, getRouterParam, readBody } from 'h3'
import { and, eq } from 'drizzle-orm'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { prompt } from '../../../db/schema'
import { collectionProviderIds } from '../../../../shared/utils/providers'
import { requireAllowedChannels } from '../../../utils/channel-access'
import { startCollection } from '../../../utils/internal-collection'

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

  const job = startCollection(brandId, providers as any, promptIds)
  return { success: true, brandId, id: job.id, jobId: job.id, status: job.status, providers }
})
