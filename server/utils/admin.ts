import { createError } from 'h3'
import { requireUser } from './require-user'
import { db } from './db'
import { eq } from 'drizzle-orm'
import { role, user, userRole } from '../db/schema'

export async function isAdminUser(userId: string) {
  const [assignment] = await db
    .select({ code: role.code })
    .from(userRole)
    .innerJoin(role, eq(userRole.roleId, role.id))
    .where(eq(userRole.userId, userId))
  if (assignment) return assignment.code === 'admin'

  // Compatibility for installations that have not run the normalized RBAC migration yet.
  const [legacy] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId))
  return legacy?.role === 'admin'
}

export async function requireAdmin(event: any) {
  const user = await requireUser(event)
  if (!(await isAdminUser(user.id))) throw createError({ statusCode: 403, statusMessage: 'Administrator access required' })
  return user
}
