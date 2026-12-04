import { createError, getRouterParam, readBody } from 'h3'
import { ContentOptimizationError, contentOptimizationRequestSchema, generateContentArticle, requireContentProvider } from '../../../data/content-optimization'
import { getContentContext, saveContentDraft } from '../../../data/content-optimization-store'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = getRouterParam(event, 'id')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const { item } = await requireBrandAccess(brandId, user.id)
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })

  const parsed = contentOptimizationRequestSchema.safeParse(await readBody(event))
  if (!parsed.success || [parsed.data.brandId, parsed.data.projectId].some(id => id !== undefined && id !== brandId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid content optimization request' })
  }

  const input = { ...parsed.data, locale: parsed.data.locale ?? 'en' as const }
  const requestId = crypto.randomUUID()
  try {
    const context = await getContentContext(brandId, input.promptId)
    requireContentProvider()
    const generated = await generateContentArticle(context, input)
    return await saveContentDraft(brandId, input, generated, input.locale)
  } catch (error) {
    console.error('[content optimization]', { brandId, requestId, error })
    if (error instanceof ContentOptimizationError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.message,
        data: { code: error.code, stage: error.stage, outputIssue: error.outputIssue, requestId }
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: 'Unable to save or load content draft',
      data: { code: 'CONTENT_OPTIMIZATION_STORAGE_FAILED', requestId }
    })
  }
})
