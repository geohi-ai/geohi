import { randomBytes, randomUUID } from 'node:crypto'
import type { BetterAuthPlugin, DBTransactionAdapter, Where } from 'better-auth'
import { and, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { activationCode, registrationSettings } from '../db/schema'
import { db } from './db'

export const registrationSettingsId = 'registration'
export const activationCodePattern = /^[A-Z0-9-]{8,64}$/

export const registrationActivationPlugin = {
  id: 'registration-activation',
  schema: {
    registrationSettings: { disableMigration: true, fields: { activationRequired: { type: 'boolean' } } },
    activationCode: {
      disableMigration: true,
      fields: { code: { type: 'string' }, enabled: { type: 'boolean' }, firstUsedAt: { type: 'date', required: false } }
    }
  }
} satisfies BetterAuthPlugin

export function createActivationCodes(count: number) {
  const codes = Array.from({ length: count }, () => ({
    id: randomUUID(),
    code: randomBytes(16).toString('hex').toUpperCase()
  }))
  return db.insert(activationCode).values(codes).returning()
}

export function normalizeActivationCode(value: unknown) {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}

export async function getActivationRequired(adapter?: DBTransactionAdapter) {
  if (adapter) {
    const settings = await adapter.findOne<{ activationRequired: boolean }>({
      model: 'registrationSettings', where: [{ field: 'id', value: registrationSettingsId }]
    })
    return settings?.activationRequired ?? false
  }
  const [settings] = await db.select({ required: registrationSettings.activationRequired })
    .from(registrationSettings).where(eq(registrationSettings.id, registrationSettingsId))
  return settings?.required ?? false
}

export async function recordActivationCodeUse(adapter: DBTransactionAdapter, value: unknown) {
  const code = normalizeActivationCode(value)
  if (!activationCodePattern.test(code)) return false

  const where: Where[] = [{ field: 'code', value: code }, { field: 'enabled', value: true }]
  const used = await adapter.update({
    model: 'activationCode',
    where: [...where, { field: 'firstUsedAt', value: null }],
    update: { firstUsedAt: new Date() }
  })
  return !!used || !!(await adapter.findOne({ model: 'activationCode', where }))
}

export async function checkActivationCode(value: unknown) {
  const code = normalizeActivationCode(value)
  if (!activationCodePattern.test(code)) return

  const [match] = await db.select({ code: activationCode.code }).from(activationCode)
    .where(and(eq(activationCode.code, code), eq(activationCode.enabled, true)))
  return match?.code
}

export async function requireRegistrationActivation(value: unknown) {
  if (await getActivationRequired() && !(await checkActivationCode(value))) {
    throw createError({
      statusCode: 403,
      statusMessage: 'A valid activation code is required',
      data: { code: 'REGISTRATION_ACTIVATION_REQUIRED' }
    })
  }
}
