import { setResponseHeader } from 'h3'
import { requireAdmin } from '../../../utils/admin'
import { getActivationRequired } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  return { activationRequired: await getActivationRequired() }
})
