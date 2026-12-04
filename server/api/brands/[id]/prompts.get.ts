import { and, count, desc, eq, ilike } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { brand, prompt } from '../../../db/schema'
import { db } from '../../../utils/db'
import { requireUser } from '../../../utils/require-user'
import { isAdminUser } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(event.context.params?.id || '')
  const [brandRow] = await db.select({ ownerId: brand.ownerId }).from(brand).where(eq(brand.id, brandId)).limit(1)
  if (!brandRow) throw createError({ statusCode: 404, statusMessage: 'Brand not found' })
  if (brandRow.ownerId !== user.id && !(await isAdminUser(user.id))) throw createError({ statusCode: 403, statusMessage: 'Brand access denied' })

  const query = getQuery(event)
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 200) : ''
  const category = typeof query.category === 'string' ? query.category.trim().slice(0, 100) : ''
  const activeOnly = query.active === 'true'
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1
  const pageSize = 10
  const filters = [eq(prompt.brandId, brandId)]
  if (activeOnly) filters.push(eq(prompt.isActive, true))
  if (search) filters.push(ilike(prompt.text, `%${search.replace(/[\\%_]/g, '\\$&')}%`))
  if (category && category !== 'all') filters.push(eq(prompt.category, category))
  const where = and(...filters)
  const [totalRow] = await db.select({ total: count() }).from(prompt).where(where)
  const total = Number(totalRow?.total || 0)
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1
  const prompts = await db.select().from(prompt).where(where)
    .orderBy(desc(prompt.updatedAt), desc(prompt.id)).limit(pageSize).offset((page - 1) * pageSize)
  return { prompts, total, page, pageSize, pageCount }
})
