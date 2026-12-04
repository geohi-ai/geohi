import { count, desc, eq, sql } from 'drizzle-orm'
import { createError, getRouterParam, setResponseHeader } from 'h3'
import { brand, prompt, promptRun } from '../../../db/schema'
import { requireAdmin } from '../../../utils/admin'
import { qualifiedBrandMentionCondition } from '../../../utils/brand-mention'
import { getAllowedChannels } from '../../../utils/channel-access'
import { db } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const brandId = getRouterParam(event, 'id', { decode: true }) ?? ''
  const [item] = await db.select({ domain: brand.domain }).from(brand).where(eq(brand.id, brandId)).limit(1)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })

  const brandFilter = eq(prompt.brandId, brandId)
  const [prompts, rates] = await Promise.all([
    db.select({ id: prompt.id, text: prompt.text, category: prompt.category, intent: prompt.intent, isActive: prompt.isActive })
      .from(prompt).where(brandFilter).orderBy(desc(prompt.updatedAt), desc(prompt.id)),
    db.select({
      id: promptRun.provider,
      total: count(),
      mentions: sql<number>`count(*) filter (where ${qualifiedBrandMentionCondition(item.domain)})`.mapWith(Number),
    }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id))
      .where(brandFilter).groupBy(promptRun.provider).orderBy(promptRun.provider),
  ])

  const providers = new Map(getAllowedChannels().map((id) => [id, { id, total: 0, mentions: 0 }]))
  const overall = { total: 0, mentions: 0 }
  for (const rate of rates) {
    providers.set(rate.id, rate)
    overall.total += rate.total
    overall.mentions += rate.mentions
  }

  return { prompts, providers: [...providers.values()], overall }
})
