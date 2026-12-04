import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { db } from '../utils/db'
import { requireUser } from '../utils/require-user'
import { isAdminUser } from '../utils/admin'
import { isQualifiedBrandMention, brandDomainUrlPattern } from '../utils/brand-domain'
import { actionItem, brand, citation, notification, prompt, promptRun, visibilitySnapshot } from '../db/schema'

export default defineEventHandler(async (event) => {
  const currentUser = await requireUser(event)
  const query = getQuery(event)
  const requestedNotificationId = String(query.notificationId || '')
  const isAdmin = await isAdminUser(currentUser.id)
  let focusedResults: { notificationId: string, brandId: string, runIds: string[], snapshotIds: string[], counts: Record<string, number> } | null = null
  if (requestedNotificationId) {
    const [item] = await db.select({ data: notification.data }).from(notification).where(and(eq(notification.id, requestedNotificationId), eq(notification.userId, currentUser.id))).limit(1)
    const metadata = item?.data as { kind?: string, brandId?: string, runIds?: unknown, snapshotIds?: unknown, counts?: unknown } | null
    if (metadata?.kind === 'collection_results' && metadata.brandId) {
      const [targetBrand] = await db.select({ id: brand.id, ownerId: brand.ownerId }).from(brand).where(eq(brand.id, metadata.brandId)).limit(1)
      if (!targetBrand || (!isAdmin && targetBrand.ownerId !== currentUser.id)) throw createError({ statusCode: 404, statusMessage: 'Collection results not found' })
      focusedResults = {
        notificationId: requestedNotificationId,
        brandId: targetBrand.id,
        runIds: Array.isArray(metadata.runIds) ? metadata.runIds.filter((id): id is string => typeof id === 'string') : [],
        snapshotIds: Array.isArray(metadata.snapshotIds) ? metadata.snapshotIds.filter((id): id is string => typeof id === 'string') : [],
        counts: metadata.counts && typeof metadata.counts === 'object'
          ? Object.fromEntries(Object.entries(metadata.counts).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1])))
          : {}
      }
    }
  }
  const brands = isAdmin ? await db.select().from(brand).orderBy(desc(brand.updatedAt)) : await db.select().from(brand).where(eq(brand.ownerId, currentUser.id)).orderBy(desc(brand.updatedAt))
  const brandIds = brands.map((item) => item.id)
  const requestedBrand = focusedResults?.brandId || String(query.brandId || '')
  const selectedBrand = brandIds.includes(requestedBrand) ? requestedBrand : brandIds[0]
  if (focusedResults && !selectedBrand) throw createError({ statusCode: 404, statusMessage: 'Collection results not found' })
  if (!selectedBrand) return { user: currentUser, isAdmin, brands, metrics: emptyMetrics, snapshots: [], prompts: [], citations: [], actions: [] }
  const brandDomain = brands.find((item) => item.id === selectedBrand)?.domain || ''
  const [snapshots, prompts, citations, actions, runs, activity] = await Promise.all([
    focusedResults
      ? focusedResults.snapshotIds.length
        ? db.select().from(visibilitySnapshot).where(and(eq(visibilitySnapshot.brandId, selectedBrand), inArray(visibilitySnapshot.id, focusedResults.snapshotIds))).orderBy(desc(visibilitySnapshot.capturedAt))
        : Promise.resolve([])
      : db.select().from(visibilitySnapshot).where(eq(visibilitySnapshot.brandId, selectedBrand)).orderBy(desc(visibilitySnapshot.capturedAt)).limit(30),
    db.select().from(prompt).where(eq(prompt.brandId, selectedBrand)).orderBy(desc(prompt.updatedAt)),
    db.select().from(citation).where(eq(citation.brandId, selectedBrand)).orderBy(desc(citation.citedAt)).limit(100),
    db.select().from(actionItem).where(eq(actionItem.brandId, selectedBrand)).orderBy(desc(actionItem.createdAt)),
    focusedResults
      ? focusedResults.runIds.length
        ? db.select({ id: promptRun.id, promptId: promptRun.promptId, provider: promptRun.provider, model: promptRun.model, answer: promptRun.answer, mentioned: promptRun.mentioned, position: promptRun.position, rawResponse: promptRun.rawResponse, ranAt: promptRun.ranAt }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id)).where(and(eq(prompt.brandId, selectedBrand), inArray(promptRun.id, focusedResults.runIds))).orderBy(desc(promptRun.ranAt))
        : Promise.resolve([])
      : db.select().from(promptRun).where(inArray(promptRun.promptId, (await db.select({ id: prompt.id }).from(prompt).where(eq(prompt.brandId, selectedBrand))).map((item) => item.id))).orderBy(desc(promptRun.ranAt)).limit(100),
    brandDomainUrlPattern(brandDomain)
      ? db.select({ date: sql<string>`to_char(${promptRun.ranAt}, 'YYYY-MM-DD')`, count: sql<number>`count(distinct ${promptRun.id})::int` }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id)).innerJoin(citation, eq(citation.promptRunId, promptRun.id)).where(and(eq(prompt.brandId, selectedBrand), eq(promptRun.mentioned, true), sql`${citation.url} ~* ${brandDomainUrlPattern(brandDomain)!}`, sql`${promptRun.ranAt} >= CURRENT_DATE - INTERVAL '371 days'`, sql`${promptRun.ranAt} < CURRENT_DATE + INTERVAL '1 day'`)).groupBy(sql`to_char(${promptRun.ranAt}, 'YYYY-MM-DD')`)
      : Promise.resolve([])
  ])
  const runCitations = runs.length
    ? await db.select().from(citation).where(inArray(citation.promptRunId, runs.map((run) => run.id))).orderBy(desc(citation.citedAt))
    : []
  const citationsByRun = new Map<string, typeof runCitations>()
  for (const item of runCitations) {
    if (!item.promptRunId) continue
    const items = citationsByRun.get(item.promptRunId) || []
    items.push(item)
    citationsByRun.set(item.promptRunId, items)
  }
  const runsWithCitations = runs.map((run) => {
    const runSources = citationsByRun.get(run.id) || []
    return { ...run, mentioned: isQualifiedBrandMention(run.mentioned, runSources, brandDomain), citations: runSources }
  })

  const snapshotCollectionIds = [...new Set(snapshots.map((item) => item.collectionId).filter((id): id is string => Boolean(id)))]
  const snapshotRuns = snapshotCollectionIds.length
    ? await db.select({ id: promptRun.id, collectionId: promptRun.collectionId, mentioned: promptRun.mentioned })
      .from(promptRun)
      .innerJoin(prompt, eq(promptRun.promptId, prompt.id))
      .where(and(eq(prompt.brandId, selectedBrand), inArray(promptRun.collectionId, snapshotCollectionIds)))
    : []
  const snapshotRunIds = snapshotRuns.map((item) => item.id)
  const snapshotCitations = snapshotRunIds.length
    ? await db.select({ promptRunId: citation.promptRunId, url: citation.url }).from(citation).where(inArray(citation.promptRunId, snapshotRunIds))
    : []
  const snapshotCitationsByRun = new Map<string, typeof snapshotCitations>()
  for (const item of snapshotCitations) {
    if (!item.promptRunId) continue
    const items = snapshotCitationsByRun.get(item.promptRunId) || []
    items.push(item)
    snapshotCitationsByRun.set(item.promptRunId, items)
  }
  const snapshotStats = new Map<string, { runCount: number, mentionedCount: number }>()
  for (const run of snapshotRuns) {
    if (!run.collectionId) continue
    const counts = snapshotStats.get(run.collectionId) || { runCount: 0, mentionedCount: 0 }
    counts.runCount++
    if (isQualifiedBrandMention(run.mentioned, snapshotCitationsByRun.get(run.id), brandDomain)) counts.mentionedCount++
    snapshotStats.set(run.collectionId, counts)
  }
  const adjustedSnapshots = snapshots.map((snapshot) => {
    const stats = snapshot.collectionId ? snapshotStats.get(snapshot.collectionId) : undefined
    if (!stats?.runCount) return snapshot
    const mentionRate = Math.round(stats.mentionedCount / stats.runCount * 100)
    return { ...snapshot, score: mentionRate, mentionRate }
  })
  const latest = adjustedSnapshots[0]
  return { user: currentUser, isAdmin, brands, selectedBrandId: selectedBrand, metrics: { score: latest?.score || 0, mentions: runsWithCitations.filter((item) => item.mentioned).length, citations: citations.length, prompts: prompts.filter((item) => item.isActive).length }, snapshots: adjustedSnapshots.reverse(), prompts, citations, actions, runs: runsWithCitations, activity, focusedResults }
})
const emptyMetrics = { score: 0, mentions: 0, citations: 0, prompts: 0 }
