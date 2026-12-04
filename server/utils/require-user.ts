import { createError, getHeaders } from 'h3'
import { auth } from './auth'
import { db } from './db'
import { eq } from 'drizzle-orm'
import { user as userTable } from '../db/schema'
import { session as sessionTable } from '../db/schema'
import { getPublicClientIp } from './client-ip'

export async function requireUser(event: any) {
  const headers = Object.entries(getHeaders(event)).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string'
  )
  const session = await auth.api.getSession({ headers: new Headers(headers) })
  if (!session?.user) throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  const [currentUser] = await db.select({ banned: userTable.banned }).from(userTable).where(eq(userTable.id, session.user.id)).limit(1)
  if (currentUser?.banned) throw createError({ statusCode: 403, statusMessage: 'Account is banned' })
  const clientIp = getPublicClientIp(event)
  if (clientIp && session.session?.id) {
    await db.update(sessionTable).set({ ipAddress: clientIp }).where(eq(sessionTable.id, session.session.id))
  }
  return session.user
}
