import { setResponseHeader } from 'h3'
import { getActivationRequired } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { activationRequired: useRuntimeConfig(event).allowSignup && await getActivationRequired() }
})
