import { desc, eq } from 'drizzle-orm'
import { db } from '../utils/db'
import { requireAdmin } from '../utils/admin'
import { brand, user } from '../db/schema'
import { collectionProviderIds, collectionProviderLabels } from '../../shared/utils/providers'
import { getAllowedChannels } from '../utils/channel-access'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const brands = await db.select({ id: brand.id, name: brand.name, domain: brand.domain, description: brand.description, ownerId: brand.ownerId, ownerEmail: user.email, isActive: brand.isActive, updatedAt: brand.updatedAt }).from(brand).leftJoin(user, eq(brand.ownerId, user.id)).orderBy(desc(brand.updatedAt))
  return { admin: { id: admin.id, email: admin.email }, brands, channels: collectionProviderIds.map((id) => ({ id, name: collectionProviderLabels[id] || id, enabled: getAllowedChannels().includes(id) })) }
})
