import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { brand } from '../../db/schema'
import { isAdminUser } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = getRouterParam(event, 'id')!
  const [row] = await db.select({ ownerId: brand.ownerId }).from(brand).where(eq(brand.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })
  if (row.ownerId !== user.id && !(await isAdminUser(user.id))) throw createError({ statusCode: 403, statusMessage: 'Brand administrator access required' })
  await db.delete(brand).where(eq(brand.id, id)); return { success: true }
})
