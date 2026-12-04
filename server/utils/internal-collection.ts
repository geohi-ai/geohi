import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { PoolClient } from 'pg'
import { pool } from './db'
import { selectedProvidersSchema } from '../data/collection-schema'
import { requireAllowedChannels } from './channel-access'
import type { BrandCollectionRequest, Provider } from '../data/types'
import { brand, citation, collectionCapture, notification, observationContext, prompt, promptRun, visibilitySnapshot } from '../db/schema'
import { isQualifiedBrandMention } from './brand-domain'
import { capture, providerModel } from '../data/providers'

type PendingCollection = {
  id: string
  brandId: string
  request: Pick<BrandCollectionRequest, 'providers' | 'promptIds' | 'schedule'>
}

export async function getCollectionJob(brandId: string, id: string) {
  const { rows } = await pool.query(`
    SELECT id, query AS "brandId", query, provider,
      CASE status WHEN 'active' THEN 'running' ELSE status END AS status,
      progress, result, error, created_at AS "createdAt", updated_at AS "updatedAt"
    FROM captures WHERE id=$1 AND query=$2 AND provider IN ('brand-collection', 'project-collection')
  `, [id, brandId])
  return rows[0]
}

function domainOf(url: string) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, '') } catch { return 'unknown' }
}

async function executeCollection(client: PoolClient, job: PendingCollection) {
  const db = drizzle({ client })
  const { promptIds, schedule } = job.request
  const providers = selectedProvidersSchema.parse(job.request.providers)
  requireAllowedChannels(providers)
  const rows = await db.select({
    promptId: prompt.id, text: prompt.text, locale: brand.locale,
    brandName: brand.name, brandDomain: brand.domain
  }).from(prompt).innerJoin(brand, eq(prompt.brandId, brand.id)).where(and(
    eq(prompt.brandId, job.brandId),
    eq(brand.isActive, true),
    schedule?.promptScope === 'all' ? undefined : eq(prompt.isActive, true),
    promptIds?.length ? inArray(prompt.id, promptIds) : undefined
  ))
  if (!rows.length) throw new Error('No eligible prompts found for this brand')

  const total = rows.length * providers.length
  let completed = 0
  const saveProgress = () => client.query(
    'UPDATE captures SET progress=$2, updated_at=now() WHERE id=$1',
    [job.id, JSON.stringify({ completed, total })]
  )
  await saveProgress()
  const results: Array<{ prompt: typeof rows[number]; provider: Provider; response: Awaited<ReturnType<typeof capture>> }> = []
  for (const provider of providers) {
    for (const item of rows) {
      const response = await capture({ provider, query: item.text, locale: item.locale || undefined, metadata: { brandName: item.brandName, brandDomain: item.brandDomain } })
      results.push({ prompt: item, provider, response })
      completed++
      await saveProgress()
    }
  }

  const collectionId = job.id
  const capturedAt = new Date()
  const runs = results.map((item) => ({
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
    locale: item.prompt.locale,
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
        model: run.model, locale: run.locale,
        searchEnabled: ['perplexity', 'doubao'].includes(run.provider)
      }).onConflictDoNothing()
      for (const [index, source] of run.response.citations.entries()) {
        await tx.insert(citation).values({
          id: `${run.id}:citation:${index}`, brandId: job.brandId, promptRunId: run.id,
          url: source.url, title: source.title || null, domain: domainOf(source.url), citedAt: run.ranAt
        }).onConflictDoNothing()
      }
    }
    const counts = { runs: runs.length, snapshots: 1, citations: runs.reduce((count, run) => count + run.response.citations.length, 0) }
    const mentionRate = Math.round((runs.filter((run) => run.mentioned).length / runs.length) * 100)
    await tx.insert(visibilitySnapshot).values({
      id: `snapshot:${collectionId}`, brandId: job.brandId, collectionId,
      score: mentionRate, mentionRate, citationCount: counts.citations,
      promptCount: rows.length, capturedAt
    }).onConflictDoNothing()
    const [owner] = await tx.select({ ownerId: brand.ownerId, name: brand.name }).from(brand).where(eq(brand.id, job.brandId))
    if (owner) await tx.insert(notification).values({
      id: crypto.randomUUID(), userId: owner.ownerId, title: 'AI visibility results ready',
      body: `${owner.name} has new collection results`, type: 'success',
      data: {
        kind: 'collection_results', brandId: job.brandId, collectionId,
        runIds: runs.map(run => run.id), snapshotIds: [`snapshot:${collectionId}`], counts
      },
      createdAt: capturedAt
    })
    const result = { brandId: job.brandId, collectionId, runs: runs.length, prompts: rows.length }
    await tx.execute(sql`
      UPDATE captures SET status='completed', dispatch_pending=false, result=${JSON.stringify(result)}::jsonb,
        error=NULL, updated_at=now() WHERE id=${job.id}
    `)
  })
}

export async function startCollection(brandId: string, providers: Provider[], promptIds: string[]) {
  const id = crypto.randomUUID()
  const request: BrandCollectionRequest = { kind: 'brand-collection', brandId, providers, promptIds }
  await pool.query(`
    INSERT INTO captures (id, provider, query, request, status, dispatch_pending)
    VALUES ($1, 'brand-collection', $2, $3, 'queued', true)
  `, [id, brandId, JSON.stringify(request)])
  return { id, status: 'queued' }
}

export async function processPendingCollection() {
  const client = await pool.connect()
  let connectionError: Error | undefined
  const onError = (error: Error) => { connectionError = error }
  client.on('error', onError)
  try {
    // A session lock is released by PostgreSQL on disconnect. The pending row
    // remains eligible after a restart until results and status commit together.
    const { rows: [lock] } = await client.query<{ acquired: boolean }>(
      'SELECT pg_try_advisory_lock(716873421, 1) AS acquired'
    )
    if (!lock?.acquired) return false
    try {
      const { rows: [job] } = await client.query<PendingCollection>(`
        SELECT id, query AS "brandId", request FROM captures
        WHERE dispatch_pending AND status IN ('queued', 'active')
          AND provider IN ('brand-collection', 'project-collection')
        ORDER BY created_at, id LIMIT 1
      `)
      if (!job) return false
      await client.query("UPDATE captures SET status='active', progress=NULL, updated_at=now() WHERE id=$1", [job.id])
      try {
        await executeCollection(client, job)
      } catch (error) {
        if (connectionError) throw connectionError
        console.error('[collection]', { id: job.id, error })
        await client.query(`
          UPDATE captures SET status='failed', dispatch_pending=false, error=$2, updated_at=now() WHERE id=$1
        `, [job.id, error instanceof Error ? error.message : 'Collection failed'])
      }
      return true
    } finally {
      await client.query('SELECT pg_advisory_unlock(716873421, 1)')
    }
  } catch (error) {
    connectionError = error instanceof Error ? error : new Error('Collection worker failed', { cause: error })
    throw error
  } finally {
    client.removeListener('error', onError)
    client.release(connectionError)
  }
}
