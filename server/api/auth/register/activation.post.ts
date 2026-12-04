import { createError, readBody } from 'h3'
import { requireRegistrationActivation } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  if (!useRuntimeConfig(event).allowSignup) {
    throw createError({ statusCode: 403, statusMessage: 'Registration is disabled' })
  }
  const body = await readBody<{ activationCode?: string }>(event)
  await requireRegistrationActivation(body?.activationCode)
  return { success: true }
})
