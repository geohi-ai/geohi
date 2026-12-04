import { desc, eq } from 'drizzle-orm'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { notification } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const items = await db.select().from(notification).where(eq(notification.userId, user.id)).orderBy(desc(notification.createdAt)).limit(50)
  return { notifications: items, unread: items.filter((item) => !item.readAt).length }
})
