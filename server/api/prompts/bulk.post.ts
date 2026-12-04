import { eq } from 'drizzle-orm'
import { createError, readBody } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { prompt, brand } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBody<any>(event)
  const brandId = String(body?.brandId || '')
  const items = Array.isArray(body?.prompts) ? body.prompts : []
  if (!brandId || !items.length) throw createError({ statusCode: 400, statusMessage: 'Brand and prompts are required' })
  const [brandRow] = await db.select({ ownerId: brand.ownerId }).from(brand).where(eq(brand.id, brandId))
  if (!brandRow) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })
  if (brandRow.ownerId !== user.id) throw createError({ statusCode: 403, statusMessage: 'Brand access denied' })
  const now = new Date()
  const values = items.map((item: any) => ({
    text: String(item.text || '').trim(),
    category: String(item.category || 'general'),
    intent: item.intent ? String(item.intent).trim() : null,
    isActive: item.isActive === true,
    hasExplicitTracking: typeof item.isActive === 'boolean'
  })).filter((item: any) => item.text)
  if (!values.length) throw createError({ statusCode: 400, statusMessage: 'No valid prompts supplied' })

  const existing = await db.select().from(prompt).where(eq(prompt.brandId, brandId))
  const existingByText = new Map(existing.map((item) => [item.text, item]))
  const created = []
  const updated = []
  const seen = new Set<string>()
  for (const item of values) {
    if (seen.has(item.text)) continue
    seen.add(item.text)
    const current = existingByText.get(item.text)
    if (current) {
      const [row] = await db.update(prompt).set({
        category: item.category,
        intent: item.intent,
        ...(item.hasExplicitTracking ? { isActive: item.isActive } : {}),
        updatedAt: now
      }).where(eq(prompt.id, current.id)).returning()
      if (row) updated.push(row)
      continue
    }
    const [row] = await db.insert(prompt).values({
      id: crypto.randomUUID(),
      brandId,
      text: item.text,
      category: item.category,
      intent: item.intent,
      isActive: item.isActive,
      createdAt: now,
      updatedAt: now
    }).returning()
    if (row) {
      created.push(row)
      existingByText.set(row.text, row)
    }
  }
  return { created, updated, count: created.length + updated.length }
})
