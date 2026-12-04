import { createError, getRouterParam, readBody } from 'h3'
import { eq } from 'drizzle-orm'
import { user } from '../../../db/schema'
import { requireAdmin } from '../../../utils/admin'
import { db } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = String(getRouterParam(event, 'id') || '')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'User ID is required' })
  if (id === admin.id) throw createError({ statusCode: 400, statusMessage: 'You cannot change your own account status' })
  const body = await readBody<{ banned?: unknown }>(event)
  if (typeof body?.banned !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'A boolean banned value is required' })
  const [updated] = await db.update(user).set({ banned: body.banned, updatedAt: new Date() }).where(eq(user.id, id)).returning({ id: user.id, banned: user.banned })
  if (!updated) throw createError({ statusCode: 404, statusMessage: 'User not found' })
  return updated
})
