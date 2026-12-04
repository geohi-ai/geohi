<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
import { Bell } from 'lucide-vue-next'

const open = ref(false)
const items = ref<any[]>([])
const unread = computed(() => items.value.filter((item) => !item.readAt).length)

async function load() {
  try {
    const result = await $fetch<any>('/api/notifications')
    items.value = result.notifications || []
  } catch { items.value = [] }
}
async function markRead(item: any) {
  if (item.readAt) return
  await $fetch(`/api/notifications/${item.id}`, { method: 'PATCH', body: { read: true } })
  item.readAt = new Date().toISOString()
}
async function openNotification(item: any) {
  await markRead(item)
  open.value = false
  await navigateTo(localePath(`/notifications/${item.id}`))
}
onMounted(load)
let refreshTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => { refreshTimer = setInterval(load, 30_000) })
onBeforeUnmount(() => { if (refreshTimer) clearInterval(refreshTimer) })
</script>
<template>
  <div class="relative flex h-9 w-9 items-center justify-center">
    <button type="button" :title="$t('ui.notifications')" class="relative grid h-8 w-8 place-items-center rounded-md text-[#68716f] hover:bg-[#f5f7f2]" @click="open = !open">
      <Bell class="h-4 w-4" /><span v-if="unread" class="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-[#b45344] px-1 text-[9px] font-bold leading-4 text-white">{{ unread > 9 ? '9+' : unread }}</span>
    </button>
    <div v-if="open" class="absolute right-0 top-10 z-30 w-[min(20rem,calc(100vw-6rem))] rounded-xl border border-[#e5e6e1] bg-white p-3 shadow-xl">
      <div class="flex items-center justify-between px-2 py-1"><h2 class="text-sm font-semibold">{{ $t('ui.notifications') }}</h2><span class="text-[11px] text-[#9ba39f]">{{ $t('messages.unread', { count: unread }) }}</span></div>
      <div class="mt-2 max-h-80 overflow-y-auto"><button v-for="item in items" :key="item.id" type="button" class="block w-full rounded-lg px-2 py-3 text-left hover:bg-[#f5f7f2]" @click="openNotification(item)"><div class="flex items-start gap-2"><span :class="['mt-1 h-2 w-2 shrink-0 rounded-full', item.readAt ? 'bg-[#dfe4dc]' : 'bg-[#9ab36e]']" /><span><span class="block text-xs font-semibold">{{ item.title }}</span><span class="mt-1 block text-xs leading-relaxed text-[#68716f]">{{ item.body }}</span><span class="mt-1 block text-[10px] text-[#9ba39f]">{{ new Date(item.createdAt).toLocaleString(locale) }}</span></span></div></button><p v-if="!items.length" class="px-2 py-8 text-center text-xs text-[#9ba39f]">{{ $t('ui.no_notifications_yet') }}</p></div>
    </div>
  </div>
</template>
