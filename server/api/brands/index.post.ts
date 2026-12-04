import { createError, readBody } from 'h3'
import { db } from '../../utils/db'
import { requireUser } from '../../utils/require-user'
import { brand } from '../../db/schema'
import { sendFeishuBrandCreated } from '../../utils/feishu-brand-created'

export default defineEventHandler(async (event) => {
  const owner = await requireUser(event)
  const body = await readBody<{ name?: string; domain?: string; description?: string; locale?: string }>(event)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const domain = typeof body?.domain === 'string' ? body.domain.trim() : ''
  if (!name || !domain) throw createError({ statusCode: 400, statusMessage: 'Name and domain are required' })

  const now = new Date()
  const [created] = await db.insert(brand).values({
    id: crypto.randomUUID(), ownerId: owner.id, name, domain,
    description: body.description?.trim() || null, locale: body.locale || 'en-US',
    isActive: true, createdAt: now, updatedAt: now
  }).returning()

  const { feishuRegistrationWebhookUrl, feishuRegistrationWebhookSecret } = useRuntimeConfig(event)
  const webhookUrl = feishuRegistrationWebhookUrl.trim()
  if (webhookUrl) {
    event.waitUntil(sendFeishuBrandCreated(webhookUrl, feishuRegistrationWebhookSecret, created))
  }
  return created
})
