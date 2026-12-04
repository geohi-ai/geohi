import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { citation } from '../../db/schema'
import { requireBrandAccess } from '../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = getRouterParam(event, 'id')!
  const [row] = await db.select({ brandId: citation.brandId }).from(citation).where(eq(citation.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Citation not found' })
  await requireBrandAccess(row.brandId, user.id)
  await db.delete(citation).where(eq(citation.id, id)); return { success: true }
})
