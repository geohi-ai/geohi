import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from '../db/schema'

export const pool = new Pool({ connectionString: useRuntimeConfig().databaseUrl })
// pg-pool otherwise only exposes database errors through Better Auth's generic
// SERVER_ERROR wrapper. Keep the original PostgreSQL diagnostics in server logs.
pool.on('error', (error) => {
  console.error('[db] PostgreSQL pool error', {
    message: error.message,
    code: (error as { code?: string }).code,
    detail: (error as { detail?: string }).detail,
    constraint: (error as { constraint?: string }).constraint
  })
})
// Drizzle ORM 1.x expects the client to be passed through a config object.
// The RC Drizzle typings currently do not infer a schema made up of pgTable
// declarations (it resolves the relation generic to `EmptyRelations`). Keep
// the runtime schema while bridging that declaration-level mismatch here.
export const db = drizzle({ client: pool, schema } as any)
