import { and, desc, eq, inArray } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { citation, collectionCapture, competitorObservation, prompt, promptRun, visibilitySnapshot } from '../../../db/schema'
import { isQualifiedBrandMention } from '../../../utils/brand-domain'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const brandAccess = await requireBrandAccess(brandId, user.id)

  const captures = await db.select().from(collectionCapture)
    .where(eq(collectionCapture.brandId, brandId))
    .orderBy(desc(collectionCapture.capturedAt))
    .limit(50)
  const captureIds = captures.map((item) => item.id)
  if (!captureIds.length) return { captures: [] }

  const [observations, runs, snapshots] = await Promise.all([
    db.select().from(competitorObservation)
      .where(inArray(competitorObservation.collectionId, captureIds))
      .orderBy(desc(competitorObservation.mentionCount)),
    db.select({ id: promptRun.id, collectionId: promptRun.collectionId, mentioned: promptRun.mentioned, position: promptRun.position })
      .from(promptRun)
      .innerJoin(prompt, eq(promptRun.promptId, prompt.id))
      .where(and(eq(prompt.brandId, brandId), inArray(promptRun.collectionId, captureIds))),
    db.select().from(visibilitySnapshot)
      .where(inArray(visibilitySnapshot.collectionId, captureIds))
      .orderBy(desc(visibilitySnapshot.capturedAt))
  ])

  const runIds = runs.map((item) => item.id)
  const citationRows = runIds.length
    ? await db.select().from(citation).where(inArray(citation.promptRunId, runIds))
    : []
  const citationsByRun = new Map<string, typeof citationRows>()
  for (const item of citationRows) {
    if (!item.promptRunId) continue
    const items = citationsByRun.get(item.promptRunId) || []
    items.push(item)
    citationsByRun.set(item.promptRunId, items)
  }

  const observationsByCapture = new Map<string, typeof observations>()
  for (const item of observations) {
    const items = observationsByCapture.get(item.collectionId) || []
    items.push(item)
    observationsByCapture.set(item.collectionId, items)
  }
  const runsByCapture = new Map<string, { runCount: number, mentionedRunCount: number, positions: number[] }>()
  for (const item of runs) {
    if (!item.collectionId) continue
    const counts = runsByCapture.get(item.collectionId) || { runCount: 0, mentionedRunCount: 0, positions: [] }
    counts.runCount++
    if (isQualifiedBrandMention(item.mentioned, citationsByRun.get(item.id), brandAccess.item.domain)) {
      counts.mentionedRunCount++
      if (item.position !== null) counts.positions.push(item.position)
    }
    runsByCapture.set(item.collectionId, counts)
  }
  const snapshotByCapture = new Map<string, typeof snapshots[number]>()
  for (const item of snapshots) {
    if (item.collectionId && !snapshotByCapture.has(item.collectionId)) snapshotByCapture.set(item.collectionId, item)
  }

  return {
    captures: captures.map((item) => {
      const counts = runsByCapture.get(item.id) || { runCount: 0, mentionedRunCount: 0, positions: [] }
      const snapshot = snapshotByCapture.get(item.id)
      const { positions, ...runCounts } = counts
      return {
        ...item,
        ...runCounts,
        averagePosition: positions.length ? Math.round(positions.reduce((sum, position) => sum + position, 0) / positions.length * 10) / 10 : null,
        mentionRate: counts.runCount ? Math.round(counts.mentionedRunCount / counts.runCount * 100) : (snapshot?.mentionRate ?? 0),
        visibilityScore: counts.runCount ? Math.round(counts.mentionedRunCount / counts.runCount * 100) : (snapshot?.score ?? null),
        citationCount: snapshot?.citationCount ?? 0,
        competitors: observationsByCapture.get(item.id) || []
      }
    })
  }
})
