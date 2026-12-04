import { createError } from 'h3'
import { collectionProviderIds } from '../../shared/utils/providers'

export function getAllowedChannels() {
  const configured = String(useRuntimeConfig().enabledChannels || '')
    .split(',').map((id) => id.trim()).filter(Boolean)
  return (configured.length ? configured : collectionProviderIds).filter((id) => collectionProviderIds.includes(id))
}

export function requireAllowedChannels(requested: string[]) {
  const allowed = new Set(getAllowedChannels())
  const denied = requested.find((channel) => !allowed.has(channel))
  if (denied) throw createError({ statusCode: 403, statusMessage: `Collection channel is not enabled for this user: ${denied}` })
  return requested
}
