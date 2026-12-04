import { requireAdmin } from '../../../utils/admin'
import { createActivationCodes } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const [created] = await createActivationCodes(1)
  return created
})
