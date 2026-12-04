import { count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import { getQuery, setResponseHeader } from 'h3'
import { brand, citation, prompt, promptRun, session, user } from '../../db/schema'
import { requireAdmin } from '../../utils/admin'
import { brandDomainUrlPattern } from '../../utils/brand-domain'
import { db } from '../../utils/db'
import { isPublicIpv4 } from '../../utils/client-ip'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')

  const query = getQuery(event)
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 200) : ''
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const filter = search ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1
  const pageSize = 20
  const [counts] = await db.select({ total: count() }).from(user).where(filter)
  const total = counts?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1
  const users = await db.select({
    id: user.id,
    name: user.name,
    email: user.email,
    banned: user.banned,
    plan: user.plan,
    createdAt: user.createdAt,
  }).from(user).where(filter)
    .orderBy(desc(user.createdAt), desc(user.id)).limit(pageSize).offset((page - 1) * pageSize)

  const recentSessions = users.length
    ? await db.select({ userId: session.userId, ipAddress: session.ipAddress, updatedAt: session.updatedAt })
      .from(session).where(inArray(session.userId, users.map(({ id }) => id)))
      .orderBy(desc(session.updatedAt))
    : []
  const latestIpByUser = new Map<string, string | null>()
  for (const item of recentSessions) {
    if (!latestIpByUser.has(item.userId) && isPublicIpv4(item.ipAddress)) latestIpByUser.set(item.userId, item.ipAddress)
  }

  const brands = users.length
    ? await db.select({
        id: brand.id,
        ownerId: brand.ownerId,
        name: brand.name,
        domain: brand.domain,
        isActive: brand.isActive,
      }).from(brand).where(inArray(brand.ownerId, users.map(({ id }) => id)))
        .orderBy(desc(brand.updatedAt), desc(brand.id))
    : []
  const brandsByUser = new Map<string, Omit<(typeof brands)[number], 'ownerId'>[]>()
  for (const { ownerId, ...item } of brands) {
    const ownedBrands = brandsByUser.get(ownerId) ?? []
    ownedBrands.push(item)
    brandsByUser.set(ownerId, ownedBrands)
  }

  const monitoredBrands = [...brandsByUser.values()].flat()
  const brandSummaries = await Promise.all(monitoredBrands.map(async (item) => {
    const domainPattern = brandDomainUrlPattern(item.domain)
    const [summary] = await db.select({
      total: count(),
      mentions: sql<number>`count(*) filter (where ${promptRun.mentioned} = true${domainPattern ? sql` and exists (select 1 from ${citation} where ${citation.promptRunId} = ${promptRun.id} and trim(${citation.url}) ~* ${domainPattern})` : sql``})`.mapWith(Number)
    }).from(promptRun).innerJoin(prompt, eq(promptRun.promptId, prompt.id))
      .where(eq(prompt.brandId, item.id))
    return [item.id, { total: summary?.total ?? 0, mentions: summary?.mentions ?? 0 }] as const
  }))
  const summaryByBrand = new Map(brandSummaries)

  return {
    users: users.map((item) => {
      const userBrands = brandsByUser.get(item.id) ?? []
      const primaryBrand = userBrands[0]
      const brandsWithUsage = userBrands.map((brandItem) => ({ ...brandItem, usage: summaryByBrand.get(brandItem.id) ?? { total: 0, mentions: 0 } }))
      return { ...item, lastIpAddress: latestIpByUser.get(item.id) ?? null, brands: brandsWithUsage, primaryBrand: brandsWithUsage[0] ?? null }
    }),
    total, page, pageCount
  }
})
