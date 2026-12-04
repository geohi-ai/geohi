import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { getBrandPromptSuggestions } from '../../../../utils/brand-prompt-suggestions'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = getRouterParam(event, 'id')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const { item } = await requireBrandAccess(brandId, user.id)
  return getBrandPromptSuggestions(item, 'supplement')
})
