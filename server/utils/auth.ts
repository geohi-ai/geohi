import { betterAuth, getCurrentAdapter } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError } from 'better-auth/api'
import * as schema from '../db/schema'
import { db } from './db'
import { sendVerificationOtpEmail } from './email'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { consumeRegistrationOtp } from './registration-otp'

const config = useRuntimeConfig()
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    transaction: true,
    schema: {
      user: schema.user, session: schema.session, account: schema.account, verification: schema.verification
    }
  }),
  secret: config.betterAuthSecret || 'development-only-secret-change-me',
  logger: { level: process.env.NODE_ENV === 'production' ? 'error' : 'debug' },
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3003',
  emailAndPassword: { enabled: true, minPasswordLength: 8, disableSignUp: !config.allowSignup, requireEmailVerification: false },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          if (!config.allowSignup) {
            throw APIError.from('FORBIDDEN', { code: 'REGISTRATION_DISABLED', message: 'Registration is disabled' })
          }

          if (!ctx) return false
          if (ctx.path === '/sign-up/email') {
            // Consume the OTP in the account creation transaction.
            const adapter = await getCurrentAdapter(ctx.context.adapter)
            if (!(await consumeRegistrationOtp(adapter, user.email, ctx.body?.otp))) {
              throw APIError.from('BAD_REQUEST', { code: 'INVALID_REGISTRATION_OTP', message: 'Invalid or expired verification code' })
            }
            return { data: { ...user, emailVerified: true } }
          }
        }
      }
    }
  },
  plugins: [emailOTP({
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
