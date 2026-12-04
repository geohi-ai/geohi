import { createError, getRouterParam } from 'h3'
import { requireUser } from '../../../../utils/require-user'
import { requireBrandAccess } from '../../../../utils/brand-access'
import { getCollectionJob } from '../../../../utils/internal-collection'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const brandId = String(getRouterParam(event, 'id') || '')
  const jobId = String(getRouterParam(event, 'jobId') || '')
  if (!brandId || !jobId) throw createError({ statusCode: 400, statusMessage: 'Brand and collection ids are required' })
  await requireBrandAccess(brandId, user.id)

  const job = getCollectionJob(jobId)
  if (!job || job.brandId !== brandId) throw createError({ statusCode: 404, statusMessage: 'Collection not found' })
  return job
})
