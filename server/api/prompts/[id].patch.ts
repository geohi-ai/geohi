import { eq } from 'drizzle-orm'
import { createError, getRouterParam, readBody } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { prompt } from '../../db/schema'
import { requireBrandAccess } from '../../utils/brand-access'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event); const id = getRouterParam(event, 'id')!; const body = await readBody<any>(event)
  const [row] = await db.select({ item: prompt, brandId: prompt.brandId }).from(prompt).where(eq(prompt.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Prompt not found' })
  await requireBrandAccess(row.brandId, user.id)
  const updates: Partial<typeof prompt.$inferInsert> = { updatedAt: new Date() }
  if (body?.text !== undefined) {
    const text = String(body.text || '').trim()
    if (!text) throw createError({ statusCode: 400, statusMessage: 'Prompt text is required' })
    updates.text = text
  }
  if (body?.category !== undefined) updates.category = String(body.category || 'general')
  if (body?.intent !== undefined) updates.intent = String(body.intent || '').trim() || null
  if (typeof body?.isActive === 'boolean') updates.isActive = body.isActive
  const [updated] = await db.update(prompt).set(updates).where(eq(prompt.id, id)).returning(); return updated
})
