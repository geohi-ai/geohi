import { and, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { notification } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = String(event.context.params?.id || '')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Notification id is required' })
  const [item] = await db.select().from(notification).where(and(eq(notification.id, id), eq(notification.userId, user.id))).limit(1)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Notification not found' })
  return { notification: item }
})
