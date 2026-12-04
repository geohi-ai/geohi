import { desc, eq, inArray } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { answerClaim, citation, competitor, entityFact, prompt, promptRun, sourceProfile } from '../../../db/schema'
import { isQualifiedBrandMention } from '../../../utils/brand-domain'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const brandAccess = await requireBrandAccess(brandId, user.id)
  const prompts = await db.select({ id: prompt.id }).from(prompt).where(eq(prompt.brandId, brandId))
  const promptIds = prompts.map((item) => item.id)
  const runs = promptIds.length ? await db.select().from(promptRun).where(inArray(promptRun.promptId, promptIds)).orderBy(desc(promptRun.ranAt)).limit(200) : []
  const runIds = runs.map((item) => item.id)
  const [claims, facts, competitors, sources, citationRows] = await Promise.all([
    runIds.length ? db.select().from(answerClaim).where(inArray(answerClaim.promptRunId, runIds)).orderBy(desc(answerClaim.confidence)).limit(100) : [],
    db.select().from(entityFact).where(eq(entityFact.brandId, brandId)).orderBy(desc(entityFact.updatedAt)).limit(100),
    db.select().from(competitor).where(eq(competitor.brandId, brandId)).orderBy(desc(competitor.mentionCount)).limit(50),
    db.select().from(sourceProfile).where(eq(sourceProfile.brandId, brandId)).orderBy(desc(sourceProfile.authority)).limit(50),
    runIds.length ? db.select().from(citation).where(inArray(citation.promptRunId, runIds)) : []
  ])
  const citationsByRun = new Map<string, typeof citationRows>()
  for (const item of citationRows) {
    if (!item.promptRunId) continue
    const items = citationsByRun.get(item.promptRunId) || []
    items.push(item)
    citationsByRun.set(item.promptRunId, items)
  }
  const adjustedRuns = runs.map((item) => ({ ...item, mentioned: isQualifiedBrandMention(item.mentioned, citationsByRun.get(item.id), brandAccess.item.domain) }))
  const mentioned = adjustedRuns.filter((item) => item.mentioned).length
  const supportedClaims = claims.filter((item) => item.supported === true).length
  const unsupportedClaims = claims.filter((item) => item.supported === false).length
  return {
    brandId,
    perception: {
      runCount: runs.length,
      mentionRate: runs.length ? Math.round(mentioned / runs.length * 100) : 0,
      claimCount: claims.length,
      supportedClaims,
      unsupportedClaims,
      topClaims: claims.slice(0, 12)
    },
    facts,
    competitors,
    sources,
    recentRuns: adjustedRuns.slice(0, 20)
  }
})
