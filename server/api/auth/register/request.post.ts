import { randomInt } from 'node:crypto'
import { createError, readBody } from 'h3'
import { eq } from 'drizzle-orm'
import { db } from '../../../utils/db'
import { sendVerificationOtpEmail } from '../../../utils/email'
import { user, verification } from '../../../db/schema'
import { requireRegistrationActivation } from '../../../utils/registration-activation'
import { registrationOtpIdentifier } from '../../../utils/registration-otp'

export default defineEventHandler(async (event) => {
  if (!useRuntimeConfig(event).allowSignup) {
    throw createError({ statusCode: 403, statusMessage: 'Registration is disabled' })
  }
  const body = await readBody<{ email?: string; activationCode?: string }>(event)
  await requireRegistrationActivation(body?.activationCode)
  const email = String(body?.email || '').trim().toLowerCase()
  if (!email || !email.includes('@')) throw createError({ statusCode: 400, statusMessage: '请输入有效的邮箱地址' })

  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1)
  if (existing) throw createError({ statusCode: 409, statusMessage: '该邮箱已注册，请直接登录' })

  const otp = String(randomInt(100000, 1000000))
  const now = new Date()
  const identifier = registrationOtpIdentifier(email)
  await db.delete(verification).where(eq(verification.identifier, identifier))
  await db.insert(verification).values({
    id: crypto.randomUUID(),
    identifier,
    value: otp,
    expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
    createdAt: now,
    updatedAt: now
  })
  await sendVerificationOtpEmail(email, otp)
  return { success: true }
})
