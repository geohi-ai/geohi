import { requireUser } from '../utils/require-user'
import { getAllowedChannels } from '../utils/channel-access'
import { providerInfo } from '../data/providers'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const allowed = new Set(getAllowedChannels())
  return { providers: Object.fromEntries(Object.entries(providerInfo()).filter(([id]) => allowed.has(id))) }
})
