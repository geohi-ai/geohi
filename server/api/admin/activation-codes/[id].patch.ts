import { eq } from 'drizzle-orm'
import { createError, getRouterParam, readBody } from 'h3'
import { activationCode } from '../../../db/schema'
import { requireAdmin } from '../../../utils/admin'
import { db } from '../../../utils/db'
import { activationCodePattern, normalizeActivationCode } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = getRouterParam(event, 'id')!
  const body = await readBody<{ code?: string; description?: string; enabled?: boolean }>(event)
  const code = normalizeActivationCode(body?.code)
  if (!activationCodePattern.test(code) || typeof body?.description !== 'string' ||
    body.description.length > 200 || typeof body.enabled !== 'boolean') {
    throw createError({
      statusCode: 400, statusMessage: 'Invalid activation code details', data: { code: 'INVALID_ACTIVATION_CODE_DETAILS' }
    })
  }

  try {
    const [updated] = await db.update(activationCode)
      .set({ code, description: body.description.trim(), enabled: body.enabled })
      .where(eq(activationCode.id, id)).returning()
    if (!updated) throw createError({ statusCode: 404, statusMessage: 'Activation code not found' })
    return updated
  } catch (error) {
    const databaseError = error as { code?: string; cause?: { code?: string } }
    if (databaseError.code === '23505' || databaseError.cause?.code === '23505') {
      throw createError({
        statusCode: 409, statusMessage: 'Activation code already exists', data: { code: 'ACTIVATION_CODE_EXISTS' }
      })
    }
    throw error
  }
})
