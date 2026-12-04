import { createError, getHeader, readBody } from 'h3'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { requireBrandAccess } from '../../utils/brand-access'
import { isQualifiedBrandMention } from '../../utils/brand-domain'
import { answerClaim, citation, collectionCapture, competitor, competitorObservation, entityFact, notification, observationContext, prompt, promptRun, brand, sourceProfile, visibilitySnapshot } from '../../db/schema'

type IngestBody = {
  brandId?: string
  collectionId?: string
  snapshots?: Array<Record<string, any>>
  runs?: Array<Record<string, any>>
  facts?: Array<Record<string, any>>
  competitors?: Array<Record<string, any>>
  sources?: Array<Record<string, any>>
}

function date(value: unknown, fallback = new Date()) {
  const parsed = value ? new Date(String(value)) : fallback
  return Number.isNaN(parsed.getTime()) ? fallback : parsed
}

export default defineEventHandler(async (event) => {
  const body = await readBody<IngestBody>(event)
  const brandId = String(body?.brandId || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'brandId is required' })

  const config = useRuntimeConfig()
  const serviceToken = String(getHeader(event, 'x-api-key') || '')
  const isService = Boolean(config.serviceToken && serviceToken && serviceToken === config.serviceToken)
  let brandAccess
  if (isService) brandAccess = await requireBrandAccess(brandId)
  else {
    const user = await requireUser(event)
    brandAccess = await requireBrandAccess(brandId, user.id)
  }
  const brandDomain = brandAccess.item.domain

  const collectionId = String(body.collectionId || crypto.randomUUID())
  const collectionCapturedAt = date(body.snapshots?.[0]?.capturedAt || body.runs?.[0]?.ranAt || body.competitors?.[0]?.observedAt)
  const counts = { snapshots: 0, runs: 0, claims: 0, citations: 0, facts: 0, competitors: 0, sources: 0 }
  const resultRunIds: string[] = []
  const resultSnapshotIds: string[] = []
  await db.transaction(async (tx) => {
    await tx.insert(collectionCapture).values({ id: collectionId, brandId, capturedAt: collectionCapturedAt, createdAt: new Date() }).onConflictDoNothing()
    const [capture] = await tx.select({ id: collectionCapture.id }).from(collectionCapture).where(and(eq(collectionCapture.id, collectionId), eq(collectionCapture.brandId, brandId)))
    if (!capture) throw createError({ statusCode: 409, statusMessage: 'Collection id is already in use' })

    const runItems = body.runs || []
    const submittedPromptIds = [...new Set(runItems.map((item) => String(item.promptId || '')).filter(Boolean))]
    const validPromptIds = submittedPromptIds.length
      ? new Set((await tx.select({ id: prompt.id }).from(prompt).where(and(eq(prompt.brandId, brandId), inArray(prompt.id, submittedPromptIds)))).map((item) => item.id))
      : new Set<string>()
    const effectiveMentions = new Map<Record<string, any>, boolean>()
    for (const item of runItems) {
      if (validPromptIds.has(String(item.promptId || ''))) {
        effectiveMentions.set(item, isQualifiedBrandMention(item.mentioned, item.citations, brandDomain))
      }
    }
    const acceptedMentions = [...effectiveMentions.values()]

    for (const item of body.snapshots || []) {
      const snapshotId = String(item.id || crypto.randomUUID())
      const [existingSnapshot] = await tx.select({ brandId: visibilitySnapshot.brandId }).from(visibilitySnapshot).where(eq(visibilitySnapshot.id, snapshotId))
      if (existingSnapshot && existingSnapshot.brandId !== brandId) throw createError({ statusCode: 409, statusMessage: 'Snapshot id is already in use' })
      resultSnapshotIds.push(snapshotId)
      const mentionRate = runItems.length
        ? (acceptedMentions.length ? Math.round(acceptedMentions.filter(Boolean).length / acceptedMentions.length * 100) : 0)
        : Number(item.mentionRate || 0)
      const score = runItems.length ? mentionRate : Number(item.score || 0)
      await tx.insert(visibilitySnapshot).values({ id: snapshotId, brandId, collectionId, score, mentionRate, citationCount: Number(item.citationCount || 0), promptCount: Number(item.promptCount || 0), capturedAt: date(item.capturedAt, collectionCapturedAt) }).onConflictDoUpdate({ target: visibilitySnapshot.id, set: { collectionId, score, mentionRate, citationCount: Number(item.citationCount || 0), promptCount: Number(item.promptCount || 0), capturedAt: date(item.capturedAt, collectionCapturedAt) } })
      counts.snapshots++
    }
    for (const item of runItems) {
      const runId = String(item.id || crypto.randomUUID())
      const promptId = String(item.promptId || '')
      if (!promptId) continue
      const [promptRow] = await tx.select({ id: prompt.id }).from(prompt).where(and(eq(prompt.id, promptId), eq(prompt.brandId, brandId)))
      if (!promptRow) continue
      resultRunIds.push(runId)
      const [existingRun] = await tx.select({ id: promptRun.id, promptId: promptRun.promptId }).from(promptRun).where(eq(promptRun.id, runId))
      if (existingRun && existingRun.promptId !== promptId) throw createError({ statusCode: 409, statusMessage: 'Run id is already in use' })
      if (!existingRun) {
        await tx.insert(promptRun).values({ id: runId, promptId, collectionId, provider: String(item.provider || 'unknown'), model: item.model ? String(item.model) : null, answer: item.answer ? String(item.answer) : null, mentioned: effectiveMentions.get(item) || false, position: item.position == null ? null : Number(item.position), rawResponse: item.rawResponse || null, ranAt: date(item.ranAt, collectionCapturedAt) })
      } else await tx.update(promptRun).set({ collectionId, mentioned: effectiveMentions.get(item) || false }).where(eq(promptRun.id, runId))
      if (item.context) await tx.insert(observationContext).values({ id: String(item.context.id || crypto.randomUUID()), promptRunId: runId, provider: String(item.context.provider || item.provider || 'unknown'), model: item.context.model ? String(item.context.model) : null, locale: item.context.locale ? String(item.context.locale) : null, region: item.context.region ? String(item.context.region) : null, searchEnabled: item.context.searchEnabled == null ? null : Boolean(item.context.searchEnabled), promptVersion: item.context.promptVersion ? String(item.context.promptVersion) : null, metadata: item.context.metadata || null }).onConflictDoNothing()
      for (const claim of item.claims || []) {
        await tx.insert(answerClaim).values({ id: String(claim.id || crypto.randomUUID()), promptRunId: runId, claim: String(claim.claim || ''), claimType: String(claim.claimType || 'general'), sentiment: claim.sentiment ? String(claim.sentiment) : null, supported: claim.supported == null ? null : Boolean(claim.supported), confidence: Number(claim.confidence || 0), sourceUrl: claim.sourceUrl ? String(claim.sourceUrl) : null, createdAt: date(claim.createdAt, date(item.ranAt)) })
        counts.claims++
      }
      for (const source of item.citations || []) {
        const url = String(source.url || '')
        if (!url) continue
        let domain = String(source.domain || '')
        if (!domain) { try { domain = new URL(url).hostname } catch { continue } }
        await tx.insert(citation).values({ id: String(source.id || crypto.randomUUID()), brandId, promptRunId: runId, url, title: source.title ? String(source.title) : null, domain, citedAt: date(source.citedAt, date(item.ranAt)) }).onConflictDoNothing()
        counts.citations++
      }
      counts.runs++
    }
    for (const item of body.facts || []) {
      await tx.insert(entityFact).values({ id: String(item.id || crypto.randomUUID()), brandId, factType: String(item.factType || 'general'), value: String(item.value || ''), sourceUrl: item.sourceUrl ? String(item.sourceUrl) : null, confidence: Number(item.confidence || 0), status: String(item.status || 'active'), observedAt: date(item.observedAt), createdAt: date(item.createdAt), updatedAt: new Date() }).onConflictDoNothing()
      counts.facts++
    }
    for (const item of body.competitors || []) {
      const name = String(item.name || '')
      if (!name) continue
      await tx.insert(competitor).values({ id: String(item.id || crypto.randomUUID()), brandId, name, domain: item.domain ? String(item.domain) : null, mentionCount: Number(item.mentionCount || 0), averagePosition: item.averagePosition == null ? null : Number(item.averagePosition), observedAt: date(item.observedAt), createdAt: date(item.createdAt), updatedAt: new Date() }).onConflictDoUpdate({ target: [competitor.brandId, competitor.name], set: { domain: item.domain ? String(item.domain) : null, mentionCount: Number(item.mentionCount || 0), averagePosition: item.averagePosition == null ? null : Number(item.averagePosition), observedAt: date(item.observedAt), updatedAt: new Date() } })
      await tx.insert(competitorObservation).values({ id: String(item.observationId || crypto.randomUUID()), collectionId, name, domain: item.domain ? String(item.domain) : null, mentionCount: Number(item.mentionCount || 0), averagePosition: item.averagePosition == null ? null : Number(item.averagePosition), observedAt: date(item.observedAt, collectionCapturedAt) }).onConflictDoUpdate({ target: [competitorObservation.collectionId, competitorObservation.name], set: { domain: item.domain ? String(item.domain) : null, mentionCount: Number(item.mentionCount || 0), averagePosition: item.averagePosition == null ? null : Number(item.averagePosition), observedAt: date(item.observedAt, collectionCapturedAt) } })
      counts.competitors++
    }
    for (const item of body.sources || []) {
      const domain = String(item.domain || '')
      if (!domain) continue
      await tx.insert(sourceProfile).values({ id: String(item.id || crypto.randomUUID()), brandId, domain, sourceType: String(item.sourceType || 'web'), citationCount: Number(item.citationCount || 0), modelCoverage: Number(item.modelCoverage || 0), authority: Number(item.authority || 0), lastCitedAt: item.lastCitedAt ? date(item.lastCitedAt) : null, updatedAt: new Date() }).onConflictDoUpdate({ target: [sourceProfile.brandId, sourceProfile.domain], set: { sourceType: String(item.sourceType || 'web'), citationCount: Number(item.citationCount || 0), modelCoverage: Number(item.modelCoverage || 0), authority: Number(item.authority || 0), lastCitedAt: item.lastCitedAt ? date(item.lastCitedAt) : null, updatedAt: new Date() } })
      counts.sources++
    }
  })
  const [brandRow] = await db.select({ ownerId: brand.ownerId, name: brand.name }).from(brand).where(eq(brand.id, brandId))
  if (brandRow) {
    const now = new Date()
    await db.insert(notification).values({
      id: crypto.randomUUID(),
      userId: brandRow.ownerId,
      title: 'AI visibility results ready',
      body: `${brandRow.name} has new collection results: ${counts.runs} runs, ${counts.citations} citations, and ${counts.snapshots} snapshots recorded.`,
      type: 'success',
      data: { kind: 'collection_results', brandId, collectionId, runIds: [...new Set(resultRunIds)], snapshotIds: [...new Set(resultSnapshotIds)], counts },
      createdAt: now
    })
  }
  return { success: true, brandId, collectionId, counts }
})
