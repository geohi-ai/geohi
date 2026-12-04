import { desc, eq } from 'drizzle-orm'
import { requireAdmin } from '../../utils/admin'
import { db } from '../../utils/db'
import { brand, user } from '../../db/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const rows = await db.select({
    id: brand.id, name: brand.name, domain: brand.domain, ownerId: brand.ownerId,
    ownerName: user.name, ownerEmail: user.email
  }).from(brand)
    .innerJoin(user, eq(brand.ownerId, user.id))
    .where(eq(brand.isActive, true))
    .orderBy(desc(brand.updatedAt))

  const customers = new Map<string, any>()
  for (const row of rows) {
    const customer = customers.get(row.ownerId) || {
      id: row.ownerId, name: row.ownerName, email: row.ownerEmail, brands: []
    }
    customer.brands.push({ id: row.id, name: row.name, domain: row.domain })
    customers.set(row.ownerId, customer)
  }
  return { customers: [...customers.values()] }
})
