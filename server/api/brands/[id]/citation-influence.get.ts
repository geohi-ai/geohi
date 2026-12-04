import { desc, eq, inArray } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { citation, observationContext, prompt, promptRun, sourceProfile } from '../../../db/schema'

type Node = { id: string, label: string, type: 'source' | 'model' | 'prompt', weight: number, citations: number, authority?: number }
type Edge = { source: string, target: string, weight: number }

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  await requireBrandAccess(brandId, user.id)

  const brandPrompts = await db.select().from(prompt).where(eq(prompt.brandId, brandId))
  const promptIds = brandPrompts.map((item) => item.id)
  if (!promptIds.length) return { nodes: [], edges: [], summary: { sources: 0, citations: 0, models: 0 } }
  const runs = await db.select().from(promptRun).where(inArray(promptRun.promptId, promptIds)).orderBy(desc(promptRun.ranAt)).limit(500)
  const runIds = runs.map((item) => item.id)
  const [citations, contexts, profiles] = await Promise.all([
    db.select().from(citation).where(eq(citation.brandId, brandId)).orderBy(desc(citation.citedAt)).limit(1000),
    runIds.length ? db.select().from(observationContext).where(inArray(observationContext.promptRunId, runIds)) : [],
    db.select().from(sourceProfile).where(eq(sourceProfile.brandId, brandId))
  ])
  const promptById = new Map(brandPrompts.map((item) => [item.id, item]))
  const runById = new Map(runs.map((item) => [item.id, item]))
  const contextByRun = new Map(contexts.map((item) => [item.promptRunId, item]))
  const authorityByDomain = new Map(profiles.map((item) => [item.domain, item.authority]))
  const sourceCounts = new Map<string, number>()
  const modelCounts = new Map<string, number>()
  const promptCounts = new Map<string, number>()
  const edgeCounts = new Map<string, number>()
  const addEdge = (source: string, target: string) => edgeCounts.set(`${source}|${target}`, (edgeCounts.get(`${source}|${target}`) || 0) + 1)
  for (const item of citations) {
    const run = item.promptRunId ? runById.get(item.promptRunId) : undefined
    if (!run) continue
    const promptItem = promptById.get(run.promptId)
    const model = contextByRun.get(run.id)?.model || run.model || run.provider || 'Unknown model'
    const sourceId = `source:${item.domain}`
    const modelId = `model:${model}`
    const promptId = `prompt:${run.promptId}`
    sourceCounts.set(item.domain, (sourceCounts.get(item.domain) || 0) + 1)
    modelCounts.set(model, (modelCounts.get(model) || 0) + 1)
    promptCounts.set(run.promptId, (promptCounts.get(run.promptId) || 0) + 1)
    addEdge(sourceId, modelId)
    addEdge(modelId, promptId)
  }
  const nodes: Node[] = [
    ...[...sourceCounts].map(([domain, citations]) => ({ id: `source:${domain}`, label: domain, type: 'source' as const, weight: citations + (authorityByDomain.get(domain) || 0) / 25, citations, authority: authorityByDomain.get(domain) || 0 })),
    ...[...modelCounts].map(([model, citations]) => ({ id: `model:${model}`, label: model, type: 'model' as const, weight: citations, citations })),
    ...[...promptCounts].map(([id, citations]) => ({ id: `prompt:${id}`, label: promptById.get(id)?.text || 'Tracked prompt', type: 'prompt' as const, weight: citations, citations }))
  ]
  const edges = [...edgeCounts].map(([key, weight]) => { const [source, target] = key.split('|'); return { source, target, weight } })
  return { nodes, edges, summary: { sources: sourceCounts.size, citations: citations.length, models: modelCounts.size } }
})
