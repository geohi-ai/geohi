import { and, desc, eq, getTableColumns, ilike, inArray, not, sql } from 'drizzle-orm'
import { createError, getQuery, getRouterParam } from 'h3'
import { citation, notification, prompt, promptRun } from '../../../db/schema'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'
import { isAdminUser } from '../../../utils/admin'
import { qualifiedBrandMentionCondition } from '../../../utils/brand-mention'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const access = await requireBrandAccess(brandId, await isAdminUser(user.id) ? undefined : user.id)
  const query = getQuery(event)
  const integer = (value: unknown, fallback: number, max: number) => {
    const number = Number(value)
    return Number.isSafeInteger(number) && number > 0 ? Math.min(number, max) : fallback
  }
  const requestedPage = integer(query.page, 1, 1_000_000)
  const pageSize = integer(query.pageSize, 20, 100)
  const scope = [eq(prompt.brandId, brandId)]
  if (query.notificationId) {
    const [item] = await db.select({ data: notification.data }).from(notification)
      .where(and(eq(notification.id, String(query.notificationId)), eq(notification.userId, user.id))).limit(1)
    const metadata = item?.data as { kind?: string, brandId?: string, runIds?: unknown } | undefined
    if (metadata?.kind !== 'collection_results' || metadata.brandId !== brandId) {
      throw createError({ statusCode: 404, statusMessage: 'Collection results not found' })
    }
    const ids = Array.isArray(metadata.runIds) ? metadata.runIds.filter((id): id is string => typeof id === 'string') : []
    scope.push(ids.length ? inArray(promptRun.id, ids) : sql`false`)
  }

  // Match the dashboard's brand mention rule before counting and paginating.
  const mentioned = qualifiedBrandMentionCondition(access.item.domain)
  const filters = [...scope]
  const search = String(query.search || '').trim()
  if (search) filters.push(ilike(prompt.text, `%${search.replace(/[\\%_]/g, '\\$&')}%`))
  if (query.provider) filters.push(eq(promptRun.provider, String(query.provider)))
  if (query.mentioned === 'true') filters.push(mentioned)
  else if (query.mentioned === 'false') filters.push(not(mentioned))
  else if (query.mentioned != null && query.mentioned !== '') throw createError({ statusCode: 400, statusMessage: 'Invalid mention filter' })

  const [[counts], providers] = await Promise.all([
    db.select({ total: sql<number>`count(*)::int` }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id)).where(and(...filters)),
    db.selectDistinct({ provider: promptRun.provider }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id)).where(and(...scope)).orderBy(promptRun.provider)
  ])
  const total = counts?.total || 0
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)))
  const runs = await db.select({ ...getTableColumns(promptRun), mentioned }).from(promptRun)
    .innerJoin(prompt, eq(promptRun.promptId, prompt.id)).where(and(...filters))
    .orderBy(desc(promptRun.ranAt), desc(promptRun.id)).limit(pageSize).offset((page - 1) * pageSize)
  const citations = runs.length ? await db.select().from(citation).where(inArray(citation.promptRunId, runs.map((run) => run.id))).orderBy(desc(citation.citedAt)) : []
  const byRun = new Map<string, typeof citations>()
  for (const source of citations) {
    if (!source.promptRunId) continue
    const sources = byRun.get(source.promptRunId) || []
    sources.push(source)
    byRun.set(source.promptRunId, sources)
  }
  return { runs: runs.map((run) => ({ ...run, citations: byRun.get(run.id) || [] })), total, page, pageSize, providers: providers.map((item) => item.provider) }
})
