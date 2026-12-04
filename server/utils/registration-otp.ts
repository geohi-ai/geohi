import type { DBTransactionAdapter } from 'better-auth'

export function registrationOtpIdentifier(email: string) {
  return `pending-registration:${email}`
}

export async function consumeRegistrationOtp(adapter: DBTransactionAdapter, email: string, otp: unknown) {
  if (typeof otp !== 'string' || !/^\d{6}$/.test(otp)) return false
  const match = await adapter.consumeOne({
    model: 'verification',
    where: [
      { field: 'identifier', value: registrationOtpIdentifier(email) },
      { field: 'value', value: otp },
      { field: 'expiresAt', operator: 'gt', value: new Date() }
    ]
  })
  return !!match
}
