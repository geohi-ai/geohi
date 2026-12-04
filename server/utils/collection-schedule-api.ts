import { createError, getRouterParam, readBody, sendNoContent, setResponseStatus, type H3Event } from 'h3'
import { requireUser } from './require-user'
import { requireBrandAccess } from './brand-access'
import { requireAllowedChannels } from './channel-access'
import { z } from 'zod'
import { scheduleSchema } from '../data/collection-schedule'
import { createCollectionSchedule, deleteCollectionSchedule, listCollectionSchedules, setCollectionScheduleEnabled } from '../data/collection-schedule-store'
import { db } from './db'
import { user } from '../db/schema'
import { eq } from 'drizzle-orm'
import { isAdminUser } from './admin'

export async function handleCollectionSchedule(event: H3Event, method: 'GET' | 'POST' | 'PATCH' | 'DELETE') {
  const currentUser = await requireUser(event)
  const brandId = getRouterParam(event, 'id')
  if (!brandId) throw createError({ statusCode: 400, statusMessage: 'Brand id is required' })
  const isSuperAdmin = await isAdminUser(currentUser.id)
  const { item } = await requireBrandAccess(brandId, isSuperAdmin ? undefined : currentUser.id)
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })

  if (method === 'GET') return { schedules: await listCollectionSchedules(brandId) }

  if (method === 'POST') {
    const body: unknown = await readBody(event)
    const input = z.object({ targetUserId: z.string().trim().optional() }).passthrough().safeParse(body)
    if (!input.success) throw createError({ statusCode: 400, statusMessage: 'Invalid schedule' })
    if (isSuperAdmin && !input.data.targetUserId) {
      throw createError({ statusCode: 400, statusMessage: 'Select a customer user and brand' })
    }
    if (isSuperAdmin && input.data.targetUserId !== item.ownerId) {
      throw createError({ statusCode: 400, statusMessage: 'The selected brand does not belong to the selected customer user' })
    }

    const [owner] = await db.select({ plan: user.plan }).from(user).where(eq(user.id, item.ownerId))
    const plan = String(owner?.plan || 'free').toLowerCase()
    const frequency = ['growth', 'scale', 'enterprise'].includes(plan) ? 'daily' : plan === 'starter' ? 'weekly' : 'monthly'
    const parsed = scheduleSchema.safeParse({ ...input.data, frequency, memberId: '' })
    if (!parsed.success) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid schedule', data: parsed.error.flatten() })
    }
    requireAllowedChannels(parsed.data.providerIds)
    const schedule = await createCollectionSchedule(brandId, parsed.data)
    setResponseStatus(event, 201)
    return schedule
  }

  const scheduleId = getRouterParam(event, 'scheduleId')
  if (!scheduleId || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(scheduleId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid collection schedule id' })
  }

  if (method === 'DELETE') {
    if (await deleteCollectionSchedule(brandId, scheduleId)) return sendNoContent(event)
  } else {
    const body = z.object({ enabled: z.boolean() }).safeParse(await readBody(event))
    if (!body.success) throw createError({ statusCode: 400, statusMessage: 'Invalid schedule update' })
    const schedule = await setCollectionScheduleEnabled(brandId, scheduleId, body.data.enabled)
    if (schedule) return schedule
  }

  throw createError({ statusCode: 404, statusMessage: 'Collection schedule not found' })
}
