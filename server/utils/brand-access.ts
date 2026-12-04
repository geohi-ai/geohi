import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { db } from './db'
import { brand } from '../db/schema'

export async function requireBrandAccess(brandId: string, userId?: string) {
  const [row] = await db.select({ item: brand }).from(brand).where(eq(brand.id, brandId))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })
  if (userId) {
    if (row.item.ownerId !== userId) throw createError({ statusCode: 403, statusMessage: 'Brand access denied' })
  }
  return row
}
