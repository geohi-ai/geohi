import { createError, getQuery, getRouterParam } from 'h3'
import { z } from 'zod'
import { listContentOptimization } from '../../../data/content-optimization-store'
import { requireUser } from '../../../utils/require-user'
import { requireBrandAccess } from '../../../utils/brand-access'

function optionalPositiveInteger(maximum: number) {
  return z.union([z.literal(''), z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().positive().max(maximum))])
    .optional().transform(value => value || undefined)
}

const listQuery = z.object({
  page: optionalPositiveInteger(1_000_000),
  pageSize: optionalPositiveInteger(100),
  locale: z.string().trim().min(1).max(35).optional()
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = getRouterParam(event, 'id')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const { item } = await requireBrandAccess(brandId, user.id)
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })
  const query = listQuery.safeParse(getQuery(event))
  if (!query.success) throw createError({ statusCode: 400, statusMessage: 'Invalid content draft query' })

  return listContentOptimization(brandId, { ...query.data, page: query.data.page ?? 1, pageSize: query.data.pageSize ?? 20 })
})
