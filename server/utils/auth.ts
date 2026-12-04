import { betterAuth, getCurrentAdapter } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, addOAuthServerContext, createAuthMiddleware, getOAuthState } from 'better-auth/api'
import * as schema from '../db/schema'
import { db } from './db'
import { sendVerificationOtpEmail } from './email'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { checkActivationCode, getActivationRequired, recordActivationCodeUse, registrationActivationPlugin } from './registration-activation'
import { consumeRegistrationOtp } from './registration-otp'

function activationRequiredError() {
  return APIError.from('FORBIDDEN', {
    code: 'REGISTRATION_ACTIVATION_REQUIRED',
    message: 'A valid activation code is required'
  })
}

const config = useRuntimeConfig()
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    transaction: true,
    schema: {
      user: schema.user, session: schema.session, account: schema.account, verification: schema.verification,
      registrationSettings: schema.registrationSettings, activationCode: schema.activationCode
    }
  }),
  secret: config.betterAuthSecret || 'development-only-secret-change-me',
  logger: { level: process.env.NODE_ENV === 'production' ? 'error' : 'debug' },
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3003',
  emailAndPassword: { enabled: true, minPasswordLength: 8, disableSignUp: !config.allowSignup, requireEmailVerification: false },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-in/social' || ctx.body?.additionalData?.activationCode === undefined) return
      if (!config.allowSignup || !(await getActivationRequired())) return
      const code = await checkActivationCode(ctx.body.additionalData.activationCode)
      if (!code) throw activationRequiredError()
      await addOAuthServerContext({ activationCode: code })
    })
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          if (!config.allowSignup) {
            throw APIError.from('FORBIDDEN', { code: 'REGISTRATION_DISABLED', message: 'Registration is disabled' })
          }

          if (!ctx) return false
          // Keep code usage and OTP consumption in the account creation transaction.
          const adapter = await getCurrentAdapter(ctx.context.adapter)
          const emailSignup = ctx.path === '/sign-up/email'
          if (await getActivationRequired(adapter)) {
            const code = emailSignup ? ctx.body?.activationCode : (await getOAuthState())?.serverContext?.activationCode
            if (!(await recordActivationCodeUse(adapter, code))) throw activationRequiredError()
          }

          if (emailSignup) {
            if (!(await consumeRegistrationOtp(adapter, user.email, ctx.body?.otp))) {
              throw APIError.from('BAD_REQUEST', { code: 'INVALID_REGISTRATION_OTP', message: 'Invalid or expired verification code' })
            }
            return { data: { ...user, emailVerified: true } }
          }
        }
      }
    }
  },
  plugins: [registrationActivationPlugin, emailOTP({
    overrideDefaultEmailVerification: true,
    sendVerificationOnSignUp: false,
    otpLength: 6,
    expiresIn: 600,
    allowedAttempts: 5,
    sendVerificationOTP: ({ email, otp }) => sendVerificationOtpEmail(email, otp)
  })],
  socialProviders: { google: { clientId: config.googleClientId || '', clientSecret: config.googleClientSecret || '', disableSignUp: !config.allowSignup } },
  trustedOrigins: [process.env.BETTER_AUTH_URL || 'http://localhost:3003']
})
