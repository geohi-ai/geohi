import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { visibilitySnapshot } from '../../db/schema'
import { requireBrandAccess } from '../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = getRouterParam(event, 'id')!
  const [row] = await db.select({ brandId: visibilitySnapshot.brandId }).from(visibilitySnapshot).where(eq(visibilitySnapshot.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Visibility snapshot not found' })
  await requireBrandAccess(row.brandId, user.id)
  await db.delete(visibilitySnapshot).where(eq(visibilitySnapshot.id, id)); return { success: true }
})
