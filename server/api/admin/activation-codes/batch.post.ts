import { createError, readBody } from 'h3'
import { activationCodeBatchLimit, isActivationCodeBatchCount } from '~/shared/utils/activation-codes'
import { requireAdmin } from '../../../utils/admin'
import { createActivationCodes } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody<{ count?: number }>(event)
  if (!isActivationCodeBatchCount(body?.count)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Count must be an integer between 1 and ${activationCodeBatchLimit}`
    })
  }
  return { codes: await createActivationCodes(body.count) }
})
