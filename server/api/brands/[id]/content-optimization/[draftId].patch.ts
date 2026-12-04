import { createError, getRouterParam, readBody } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { updateContentDraft } from '../../../../data/content-optimization-store'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const draftId = String(getRouterParam(event, 'draftId') || '')
  if (!brandId || !draftId) throw createError({ statusCode: 400, statusMessage: 'Brand and draft ids are required' })
  const { item } = await requireBrandAccess(brandId, user.id)
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })
  const body = await readBody<{ content?: unknown }>(event)
  if (typeof body?.content !== 'string') throw createError({ statusCode: 400, statusMessage: 'Draft content is required' })
  if (body.content.length > 100_000) throw createError({ statusCode: 400, statusMessage: 'Article content exceeds the 100,000 character limit' })

  const draft = await updateContentDraft(brandId, draftId, body.content)
  if (!draft) throw createError({ statusCode: 404, statusMessage: 'Draft not found in brand' })
  return draft
})
