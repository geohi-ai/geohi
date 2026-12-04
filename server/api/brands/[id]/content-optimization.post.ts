import { createError, getRouterParam, readBody } from 'h3'
import { and, eq } from 'drizzle-orm'
import { prompt } from '../../../db/schema'
import { db } from '../../../utils/db'
import { geoDataProxyError } from '../../../utils/geo-data-proxy-error'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { requestContentGeneration } from '../../../utils/content-generation-request'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const body = await readBody<{ mode?: unknown; promptId?: unknown; content?: unknown; locale?: unknown }>(event)
  const mode = body?.mode === undefined ? 'prompt' : body.mode
  if (mode !== 'prompt' && mode !== 'general') throw createError({ statusCode: 400, statusMessage: 'Content optimization mode must be prompt or general' })
  const promptId = typeof body?.promptId === 'string' ? body.promptId.trim() : ''
  let selectedPrompt: { id: string; text: string } | undefined
  if (mode === 'prompt') {
    if (!promptId) throw createError({ statusCode: 400, statusMessage: 'A GEO prompt is required in prompt mode' })
    selectedPrompt = (await db.select({ id: prompt.id, text: prompt.text }).from(prompt).where(and(eq(prompt.id, promptId), eq(prompt.brandId, brandId))).limit(1))[0]
    if (!selectedPrompt) throw createError({ statusCode: 404, statusMessage: 'Prompt not found in this brand' })
  }
  const content = typeof body.content === 'string' ? body.content : ''
  if (content.length > 100_000) throw createError({ statusCode: 400, statusMessage: 'Article content exceeds the 100,000 character limit' })
  if (mode === 'general' && !content.trim()) throw createError({ statusCode: 400, statusMessage: 'Article content is required in general mode' })

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const path = String(config.geoDataContentOptimizationPath || '/v1/brands/{brandId}/content-optimization').replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data content optimization is not configured' })

  try {
    return await requestContentGeneration(`${baseUrl}${path}`, String(config.serviceToken),
      { brandId, mode, ...(selectedPrompt ? { promptId: selectedPrompt.id, promptText: selectedPrompt.text } : {}), content, locale: typeof body.locale === 'string' ? body.locale : 'en' },
      Number(config.geoDataContentOptimizationTimeoutMs))
  } catch (error: any) {
    throw geoDataProxyError(error, 'Unable to generate a content draft')
  }
})
