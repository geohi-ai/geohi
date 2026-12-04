import { toWebRequest } from 'h3'
import { auth } from '../../utils/auth'

function describeError(error: unknown): Record<string, unknown> {
  if (!error || typeof error !== 'object') return { message: String(error) }
  const value = error as Record<string, unknown>
  return {
    name: value.name,
    message: value.message,
    code: value.code,
    detail: value.detail,
    constraint: value.constraint,
    table: value.table,
    column: value.column,
    cause: value.cause && value.cause !== error ? describeError(value.cause) : undefined
  }
}

export default defineEventHandler(async (event) => {
  try {
    return await auth.handler(toWebRequest(event))
  } catch (error) {
    console.error('[auth] request failed', describeError(error))
    throw error
  }
})
