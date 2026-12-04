import { eq } from 'drizzle-orm'
import { createError, getRouterParam, readBody } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { brand } from '../../db/schema'
import { isAdminUser } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = getRouterParam(event, 'id')!; const body = await readBody<any>(event)
  const [row] = await db.select({ item: brand, ownerId: brand.ownerId }).from(brand).where(eq(brand.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })
  if (row.ownerId !== user.id && !(await isAdminUser(user.id))) throw createError({ statusCode: 403, statusMessage: 'Brand administrator access required' })
  const name = body?.name?.trim(); const domain = body?.domain?.trim()
  if (!name || !domain) throw createError({ statusCode: 400, statusMessage: 'Name and domain are required' })
  const [updated] = await db.update(brand).set({ name, domain, description: body.description?.trim() || null, isActive: body.isActive === false ? false : true, updatedAt: new Date() }).where(eq(brand.id, id)).returning()
  return updated
})
