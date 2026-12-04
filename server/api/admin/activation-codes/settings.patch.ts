import { createError, readBody } from 'h3'
import { registrationSettings } from '../../../db/schema'
import { requireAdmin } from '../../../utils/admin'
import { db } from '../../../utils/db'
import { registrationSettingsId } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody<{ activationRequired?: boolean }>(event)
  if (typeof body?.activationRequired !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Activation requirement must be a boolean' })
  }
  const { activationRequired } = body
  await db.insert(registrationSettings).values({ id: registrationSettingsId, activationRequired })
    .onConflictDoUpdate({ target: registrationSettings.id, set: { activationRequired } })
  return { activationRequired }
})
