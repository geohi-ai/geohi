import { and, eq, inArray } from 'drizzle-orm'
import { db } from './db'
import { brand, citation, collectionCapture, notification, observationContext, prompt, promptRun, visibilitySnapshot } from '../db/schema'
import { isQualifiedBrandMention } from './brand-domain'
import { capture, providerModel } from '../data/providers'
import type { Provider } from '../data/types'

export type CollectionJob = {
  id: string
  brandId: string
  status: 'queued' | 'running' | 'completed' | 'failed'
  progress: { completed: number; total: number }
  result?: Record<string, unknown>
  error?: string
}

const jobs = new Map<string, CollectionJob>()

export function getCollectionJob(id: string) {
  return jobs.get(id)
}

function domainOf(url: string) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, '') } catch { return 'unknown' }
}

async function executeCollection(job: CollectionJob, providers: Provider[], promptIds: string[]) {
  job.status = 'running'
  const rows = await db.select({
    promptId: prompt.id, text: prompt.text, locale: brand.locale,
    brandName: brand.name, brandDomain: brand.domain
  }).from(prompt).innerJoin(brand, eq(prompt.brandId, brand.id)).where(and(
    eq(prompt.brandId, job.brandId), eq(prompt.isActive, true), inArray(prompt.id, promptIds)
  ))
  if (!rows.length) throw new Error('No active prompts found for this brand')

  const total = rows.length * providers.length
  job.progress = { completed: 0, total }
  const results: Array<{ prompt: typeof rows[number]; provider: Provider; response: any }> = []
  for (const provider of providers) {
    for (const item of rows) {
      const response = await capture({ provider, query: item.text, locale: item.locale || undefined, metadata: { brandName: item.brandName, brandDomain: item.brandDomain } })
      results.push({ prompt: item, provider, response })
      job.progress.completed++
    }
  }

  const collectionId = job.id
  const capturedAt = new Date()
  const runs = results.map((item, index) => ({
    id: `${collectionId}:${item.prompt.promptId}:${item.provider}`,
    promptId: item.prompt.promptId,
    provider: item.provider,
    model: providerModel(item.provider),
    answer: item.response.answer,
    mentioned: isQualifiedBrandMention(
      Boolean(item.response.answer?.toLowerCase().includes(item.prompt.brandName.toLowerCase())),
      item.response.citations,
      item.prompt.brandDomain
    ),
    ranAt: new Date(item.response.capturedAt || capturedAt),
    response: item.response
  }))

  await db.transaction(async (tx) => {
    await tx.insert(collectionCapture).values({ id: collectionId, brandId: job.brandId, capturedAt, createdAt: capturedAt }).onConflictDoNothing()
    for (const run of runs) {
      await tx.insert(promptRun).values({
        id: run.id, promptId: run.promptId, collectionId, provider: run.provider,
        model: run.model, answer: run.answer, mentioned: run.mentioned, ranAt: run.ranAt
      }).onConflictDoNothing()
      await tx.insert(observationContext).values({
        id: `${run.id}:context`, promptRunId: run.id, provider: run.provider,
        model: run.model, locale: run.response.locale || null,
        searchEnabled: ['perplexity', 'doubao'].includes(run.provider)
      }).onConflictDoNothing()
      for (const [index, source] of run.response.citations.entries()) {
        await tx.insert(citation).values({
          id: `${run.id}:citation:${index}`, brandId: job.brandId, promptRunId: run.id,
          url: source.url, title: source.title || null, domain: domainOf(source.url), citedAt: run.ranAt
        }).onConflictDoNothing()
      }
    }
    const mentionRate = runs.length ? Math.round((runs.filter((run) => run.mentioned).length / runs.length) * 100) : 0
    await tx.insert(visibilitySnapshot).values({
      id: `snapshot:${collectionId}`, brandId: job.brandId, collectionId,
      score: mentionRate, mentionRate, citationCount: runs.reduce((count, run) => count + run.response.citations.length, 0),
      promptCount: rows.length, capturedAt
    }).onConflictDoNothing()
    const [owner] = await tx.select({ ownerId: brand.ownerId, name: brand.name }).from(brand).where(eq(brand.id, job.brandId))
    if (owner) await tx.insert(notification).values({
      id: crypto.randomUUID(), userId: owner.ownerId, title: 'AI visibility results ready',
      body: `${owner.name} has new collection results`, type: 'success',
      data: { kind: 'collection_results', brandId: job.brandId, collectionId }, createdAt: capturedAt
    })
  })

  job.status = 'completed'
  job.result = { brandId: job.brandId, collectionId, runs: runs.length, prompts: rows.length }
}

export function startCollection(brandId: string, providers: Provider[], promptIds: string[]) {
  const id = crypto.randomUUID()
  const job: CollectionJob = { id, brandId, status: 'queued', progress: { completed: 0, total: 0 } }
  jobs.set(id, job)
  void executeCollection(job, providers, promptIds).catch((error) => {
    job.status = 'failed'
    job.error = error instanceof Error ? error.message : String(error)
  })
  return job
}
