import { and, eq } from 'drizzle-orm'
import { createError, readBody } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { notification } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = String(event.context.params?.id || '')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Notification id is required' })
  const body = await readBody<{ read?: boolean }>(event)
  const [updated] = await db.update(notification).set({ readAt: body?.read === false ? null : new Date() }).where(and(eq(notification.id, id), eq(notification.userId, user.id))).returning()
  if (!updated) throw createError({ statusCode: 404, statusMessage: 'Notification not found' })
  return updated
})
