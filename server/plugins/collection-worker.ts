import { prepareDueCollections } from '../data/collection-schedule-store'
import { processPendingCollection } from '../utils/internal-collection'

export default defineNitroPlugin((nitroApp) => {
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined

  async function tick() {
    let processed = false
    try {
      await prepareDueCollections()
      if (!stopped) processed = await processPendingCollection()
    } catch (error) {
      console.error('[collection worker]', error)
    } finally {
      if (!stopped) {
        timer = setTimeout(tick, processed ? 0 : 15_000)
        timer.unref()
      }
    }
  }

  nitroApp.hooks.hook('close', () => {
    stopped = true
    clearTimeout(timer)
  })
  void tick()
})
