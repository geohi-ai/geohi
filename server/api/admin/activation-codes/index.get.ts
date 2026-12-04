import { count, desc, isNotNull, isNull } from 'drizzle-orm'
import { getQuery, setResponseHeader } from 'h3'
import { activationCode } from '../../../db/schema'
import { requireAdmin } from '../../../utils/admin'
import { db } from '../../../utils/db'
import { getActivationRequired } from '../../../utils/registration-activation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const query = getQuery(event)
  const filter = query.usage === 'used' ? isNotNull(activationCode.firstUsedAt)
    : query.usage === 'unused' ? isNull(activationCode.firstUsedAt) : undefined
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1
  const pageSize = 20
  const [activationRequired, listing] = await Promise.all([
    getActivationRequired(),
    db.transaction(async (tx) => {
      const [counts] = await tx.select({ total: count() }).from(activationCode).where(filter)
      const total = counts?.total ?? 0
      const pageCount = Math.max(1, Math.ceil(total / pageSize))
      const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1
      const codes = await tx.select().from(activationCode).where(filter)
        .orderBy(desc(activationCode.createdAt), desc(activationCode.id))
        .limit(pageSize).offset((page - 1) * pageSize)
      return { codes, total, page, pageCount }
    }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
  ])
  return { activationRequired, ...listing }
})
