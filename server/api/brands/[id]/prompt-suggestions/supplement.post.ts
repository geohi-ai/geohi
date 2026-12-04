import { createError, getRouterParam } from 'h3'
import { eq } from 'drizzle-orm'
import { db } from '../../../../utils/db'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { prompt } from '../../../../db/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const config = useRuntimeConfig()
  const baseUrl = String(config.geoDataUrl || '').replace(/\/$/, '')
  const configuredPath = String(config.geoDataPromptSupplementPath || config.geoDataPromptSuggestionsPath || '/v1/brands/{brandId}/prompt-suggestions')
  const path = configuredPath.replace('{brandId}', encodeURIComponent(brandId))
  if (!baseUrl || !config.serviceToken) throw createError({ statusCode: 503, statusMessage: 'geohi-data prompt suggestions are not configured' })

  const existingPrompts = await db.select({ text: prompt.text, category: prompt.category, intent: prompt.intent })
    .from(prompt)
    .where(eq(prompt.brandId, brandId))
    .limit(500)

  let result: any
  try {
    result = await $fetch<any>(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'x-api-key': String(config.serviceToken) },
      body: {
        mode: 'supplement',
        focus: ['seo', 'geo'],
        existingPrompts
      }
    })
  } catch (error: any) {
    throw createError({
      statusCode: error?.response?.status || 502,
      statusMessage: error?.data?.error || error?.data?.message || error?.data?.statusMessage || 'Unable to generate supplemental brand prompt suggestions'
    })
  }
  if (result?.mode !== 'supplement') {
    throw createError({ statusCode: 502, statusMessage: 'The geohi-data service does not support supplemental prompt generation yet' })
  }
  return result
})
