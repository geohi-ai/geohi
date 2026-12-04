import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { deleteContentDraft } from '../../../../data/content-optimization-store'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const draftId = String(getRouterParam(event, 'draftId') || '')
  if (!brandId || !draftId) throw createError({ statusCode: 400, statusMessage: 'Brand and draft ids are required' })
  const { item } = await requireBrandAccess(brandId, user.id)
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })

  if (!await deleteContentDraft(brandId, draftId)) {
    throw createError({ statusCode: 404, statusMessage: 'Draft not found in brand' })
  }
  return { success: true }
})
