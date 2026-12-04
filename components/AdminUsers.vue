<script setup lang="ts">
import { ExternalLink, Search, X } from 'lucide-vue-next'
import { collectionProviderLabels } from '~/shared/utils/providers'

const { t, locale } = useI18n()
const search = ref('')
const appliedSearch = ref('')
const directory = ref<Awaited<ReturnType<typeof fetchUsers>>>()
const usersLoading = ref(true)
const usersFailed = ref(false)
const requestedPage = ref(1)
const drawerOpen = ref(false)
const selectedUserId = ref('')
const selectedBrandId = ref('')
const selectedUser = computed(() => directory.value?.users.find((item) => item.id === selectedUserId.value))
const selectedBrand = computed(() => selectedUser.value?.brands.find((item) => item.id === selectedBrandId.value))
const statusUpdatingId = ref('')
const statusError = ref('')

function fetchUsers(page: number) {
  return $fetch('/api/admin/users', { query: { search: appliedSearch.value, page } })
}
async function loadUsers(page = 1) {
  requestedPage.value = page
  usersLoading.value = true
  usersFailed.value = false
  try { directory.value = await fetchUsers(page) } catch { usersFailed.value = true } finally { usersLoading.value = false }
}
function submitSearch() { appliedSearch.value = search.value.trim(); void loadUsers() }
function formatDate(value: string | Date) { return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }).format(new Date(value)) }
function formatRate(usage?: { total: number, mentions: number }) { return usage?.total ? new Intl.NumberFormat(locale.value, { style: 'percent' }).format(usage.mentions / usage.total) : '—' }
function openDetails(userId: string) {
  selectedUserId.value = userId
  selectedBrandId.value = directory.value?.users.find((item) => item.id === userId)?.brands[0]?.id ?? ''
  drawerOpen.value = true
}
function closeDetails() { drawerOpen.value = false }
async function toggleBan(item: { id: string, banned: boolean, name?: string, email: string }) {
  const nextBanned = !item.banned
  if (nextBanned && !window.confirm(t('adminUsers.banConfirm'))) return
  statusUpdatingId.value = item.id
  statusError.value = ''
  try {
    const updated = await $fetch(`/api/admin/users/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: { banned: nextBanned } })
    const listed = directory.value?.users.find((entry) => entry.id === item.id)
    if (listed) listed.banned = updated.banned
  } catch {
    statusError.value = t('adminUsers.banFailed')
  } finally {
    statusUpdatingId.value = ''
  }
}
function fetchBrandUsage(id: string, signal: AbortSignal) { return $fetch(`/api/admin/brand-usage/${encodeURIComponent(id)}`, { signal }) }
const usage = ref<Awaited<ReturnType<typeof fetchBrandUsage>>>()
const brandLoading = ref(false)
const brandFailed = ref(false)
const brandRetry = ref(0)
watch([selectedBrandId, brandRetry], async ([id], _, onCleanup) => {
  usage.value = undefined
  brandFailed.value = false
  brandLoading.value = Boolean(id && drawerOpen.value)
  if (!id || !drawerOpen.value) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try { const result = await fetchBrandUsage(id, controller.signal); if (!controller.signal.aborted) usage.value = result }
  catch { if (!controller.signal.aborted) brandFailed.value = true }
  finally { if (!controller.signal.aborted) brandLoading.value = false }
})
watch(drawerOpen, (open) => { if (open) brandRetry.value++ })
onMounted(() => loadUsers())
</script>

<template>
  <section class="mt-8 border border-[#e5e6e1] bg-white" :aria-label="t('adminUsers.title')">
    <div class="flex flex-col gap-3 border-b border-[#e5e6e1] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div><h2 class="text-lg font-semibold">{{ t('adminUsers.title') }}</h2><p v-if="directory && !usersFailed" class="mt-1 text-sm text-[#68716f]">{{ t('adminUsers.total', { count: directory.total }) }}</p></div>
      <form class="flex w-full gap-2 sm:w-auto" @submit.prevent="submitSearch"><label class="relative min-w-0 flex-1 sm:w-64"><span class="sr-only">{{ t('adminUsers.search') }}</span><Search aria-hidden="true" class="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#68716f]" /><input v-model="search" type="search" maxlength="200" :placeholder="t('adminUsers.search')" class="w-full rounded-lg border border-[#dfe4dc] py-2.5 pl-9 pr-3 text-sm" /></label><button type="submit" :disabled="usersLoading" class="rounded-lg bg-[#1f5c4d] px-3 text-sm font-semibold text-white disabled:opacity-50">{{ t('ui.search_results') }}</button></form>
    </div>
    <p v-if="usersLoading" role="status" class="p-8 text-center text-sm text-[#68716f]">{{ t('adminUsers.loading') }}</p>
    <p v-else-if="usersFailed" role="alert" class="p-8 text-center text-sm text-[#b45344]">{{ t('adminUsers.loadFailed') }} <button type="button" class="ml-2 font-semibold underline" @click="loadUsers(requestedPage)">{{ t('ui.retry') }}</button></p>
    <p v-else-if="!directory?.users.length" class="p-8 text-center text-sm text-[#68716f]">{{ t('adminUsers.empty') }}</p>
    <template v-else>
      <p v-if="statusError" role="alert" class="border-b border-[#efd3cd] bg-[#fff8f6] px-5 py-3 text-sm text-[#b45344]">{{ statusError }}</p>
      <div class="overflow-x-auto"><table class="w-full min-w-[980px] text-left text-sm"><thead class="border-b border-[#edf0ea] bg-[#fafbf9] text-xs font-semibold uppercase tracking-[.08em] text-[#68716f]"><tr><th class="px-5 py-3">{{ t('adminUsers.user') }}</th><th class="px-5 py-3">{{ t('adminUsers.ipAddress') }}</th><th class="px-5 py-3">{{ t('adminUsers.registered') }}</th><th class="px-5 py-3">{{ t('adminUsers.primarySite') }}</th><th class="px-5 py-3">{{ t('adminUsers.mentionRate') }}</th><th class="px-5 py-3">{{ t('adminUsers.active') }}</th><th class="px-5 py-3 text-right">{{ t('adminUsers.details') }}</th></tr></thead><tbody class="divide-y divide-[#edf0ea]"><tr v-for="item in directory.users" :key="item.id" class="hover:bg-[#fafbf9]"><td class="max-w-[250px] px-5 py-4"><strong class="block break-all font-semibold">{{ item.name || item.email }}</strong><span v-if="item.name" class="mt-0.5 block break-all text-xs text-[#68716f]">{{ item.email }}</span></td><td class="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#68716f]">{{ item.lastIpAddress || '—' }}</td><td class="whitespace-nowrap px-5 py-4 text-[#68716f]">{{ formatDate(item.createdAt) }}</td><td class="max-w-[250px] px-5 py-4"><template v-if="item.primaryBrand"><span class="block truncate font-medium">{{ item.primaryBrand.name }}</span><span class="mt-0.5 block truncate text-xs text-[#68716f]">{{ item.primaryBrand.domain }}</span></template><span v-else class="text-[#9ba39f]">{{ t('ui.no_brands_yet') }}</span></td><td class="whitespace-nowrap px-5 py-4 font-medium tabular-nums text-[#1f5c4d]">{{ formatRate(item.primaryBrand?.usage) }}</td><td class="whitespace-nowrap px-5 py-4"><span :class="['rounded px-2 py-1 text-xs font-semibold', item.banned ? 'bg-[#fff1ee] text-[#b45344]' : 'bg-[#edf4e8] text-[#1f5c4d]']">{{ t(item.banned ? 'adminUsers.banned' : 'adminUsers.active') }}</span></td><td class="px-5 py-4 text-right"><div class="flex justify-end gap-2"><button type="button" class="rounded-lg border border-[#9ab36e] px-3 py-2 text-xs font-semibold text-[#1f5c4d] hover:bg-[#edf4e8]" @click="openDetails(item.id)">{{ t('adminUsers.details') }}</button><button type="button" :disabled="statusUpdatingId === item.id" :class="['rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50', item.banned ? 'border-[#9ab36e] text-[#1f5c4d] hover:bg-[#edf4e8]' : 'border-[#d7a49b] text-[#b45344] hover:bg-[#fff1ee]']" @click="toggleBan(item)">{{ t(item.banned ? 'adminUsers.unban' : 'adminUsers.ban') }}</button></div></td></tr></tbody></table></div>
      <div v-if="directory.pageCount > 1" class="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e6e1] p-4 text-xs"><button type="button" :disabled="directory.page <= 1" class="rounded border border-[#dfe4dc] px-2 py-1.5 disabled:opacity-50" @click="loadUsers(directory.page - 1)">{{ t('ui.previous_page') }}</button><span>{{ t('ui.results_page', { page: directory.page, pages: directory.pageCount }) }}</span><button type="button" :disabled="directory.page >= directory.pageCount" class="rounded border border-[#dfe4dc] px-2 py-1.5 disabled:opacity-50" @click="loadUsers(directory.page + 1)">{{ t('ui.next_page') }}</button></div>
    </template>
  </section>

  <Teleport to="body"><div v-if="drawerOpen" class="fixed inset-0 z-40 bg-[#17201f]/35" @click.self="closeDetails"><aside class="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-[#f8f7f4] shadow-2xl" role="dialog" aria-modal="true" :aria-label="t('adminUsers.details')"><header class="flex items-start justify-between gap-4 border-b border-[#e5e6e1] bg-white px-5 py-4 sm:px-6"><div class="min-w-0"><p class="text-xs font-semibold uppercase tracking-[.14em] text-[#568167]">{{ t('adminUsers.details') }}</p><h2 class="mt-1 break-all text-xl font-semibold">{{ selectedUser?.name || selectedUser?.email }}</h2><p v-if="selectedUser?.name" class="mt-0.5 break-all text-sm text-[#68716f]">{{ selectedUser.email }}</p></div><button type="button" class="shrink-0 rounded-lg p-2 text-[#68716f] hover:bg-[#f5f7f2]" :aria-label="t('ui.close')" @click="closeDetails"><X aria-hidden="true" class="h-5 w-5" /></button></header>
    <div v-if="selectedUser" class="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6"><div class="mb-5 flex items-center justify-between gap-3"><span :class="['rounded px-2 py-1 text-xs font-semibold', selectedUser.banned ? 'bg-[#fff1ee] text-[#b45344]' : 'bg-[#edf4e8] text-[#1f5c4d]']">{{ t(selectedUser.banned ? 'adminUsers.banned' : 'adminUsers.active') }}</span><button type="button" :disabled="statusUpdatingId === selectedUser.id" :class="['rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50', selectedUser.banned ? 'border-[#9ab36e] text-[#1f5c4d]' : 'border-[#d7a49b] text-[#b45344]']" @click="toggleBan(selectedUser)">{{ t(selectedUser.banned ? 'adminUsers.unban' : 'adminUsers.ban') }}</button></div><dl class="grid grid-cols-3 gap-4 border-b border-[#dfe4dc] pb-5 text-sm"><div><dt class="text-[#68716f]">{{ t('adminUsers.registered') }}</dt><dd class="mt-1 font-medium">{{ formatDate(selectedUser.createdAt) }}</dd></div><div><dt class="text-[#68716f]">{{ t('ui.plan') }}</dt><dd class="mt-1 font-medium">{{ selectedUser.plan }}</dd></div><div><dt class="text-[#68716f]">{{ t('adminUsers.ipAddress') }}</dt><dd class="mt-1 break-all font-mono text-xs">{{ selectedUser.lastIpAddress || '—' }}</dd></div></dl>
      <div class="mt-5"><h3 class="text-xs font-semibold uppercase tracking-[.12em] text-[#568167]">{{ t('adminUsers.monitoringBrands') }}</h3><p v-if="!selectedUser.brands.length" class="mt-3 text-sm text-[#68716f]">{{ t('ui.no_brands_yet') }}</p><div v-else class="mt-3 space-y-2"><button v-for="item in selectedUser.brands" :key="item.id" type="button" :class="['flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left', item.id === selectedBrandId ? 'border-[#9ab36e] bg-[#edf4e8]' : 'border-[#dfe4dc] bg-white hover:border-[#9ab36e]']" @click="selectedBrandId = item.id"><span class="min-w-0"><strong class="block truncate text-sm">{{ item.name }}</strong><span class="mt-1 flex items-center gap-1 truncate text-xs text-[#68716f]">{{ item.domain }} <ExternalLink aria-hidden="true" class="h-3 w-3 shrink-0" /></span></span><span class="shrink-0 text-sm font-semibold tabular-nums text-[#1f5c4d]">{{ formatRate(item.usage) }}</span></button></div></div>
      <div v-if="selectedBrand" class="mt-6 space-y-5"><div v-if="brandLoading" role="status" class="border border-[#e5e6e1] bg-white p-5 text-sm text-[#68716f]">{{ t('ui.loading_brand_data') }}</div><div v-else-if="brandFailed" role="alert" class="border border-[#efd3cd] bg-[#fff8f6] p-5 text-sm text-[#b45344]">{{ t('adminUsers.brandLoadFailed') }} <button type="button" class="ml-2 font-semibold underline" @click="brandRetry++">{{ t('ui.retry') }}</button></div><template v-else-if="usage"><section class="border border-[#e5e6e1] bg-white p-5"><h3 class="text-lg font-semibold">{{ t('ui.provider_mention_rates') }}</h3><p class="mt-1 text-sm text-[#68716f]">{{ t('adminUsers.mentionScope') }}</p><div class="mt-4 flex items-baseline justify-between gap-2 rounded-lg bg-[#edf4e8] px-4 py-3"><span class="text-sm font-medium">{{ t('adminUsers.overallMentionRate') }}</span><span class="text-lg font-semibold tabular-nums text-[#1f5c4d]">{{ formatRate(usage.overall) }} <span class="text-xs font-normal text-[#68716f]">({{ usage.overall.mentions }}/{{ usage.overall.total }})</span></span></div><dl v-if="usage.overall.total" class="mt-2 divide-y divide-[#edf0ea]"><div v-for="provider in usage.providers" :key="provider.id" class="flex items-baseline justify-between gap-3 py-2.5 text-sm"><dt>{{ collectionProviderLabels[provider.id] || provider.id }}</dt><dd class="tabular-nums">{{ formatRate(provider) }} <span v-if="provider.total" class="text-xs text-[#68716f]">({{ provider.mentions }}/{{ provider.total }})</span></dd></div></dl><p v-else class="mt-4 text-sm text-[#68716f]">{{ t('ui.no_provider_runs_yet') }}</p></section><section class="border border-[#e5e6e1] bg-white p-5"><h3 class="text-lg font-semibold">{{ t('adminUsers.geoPrompts') }} <span class="ml-1 text-sm font-normal text-[#68716f]">{{ usage.prompts.length }}</span></h3><p v-if="!usage.prompts.length" class="mt-4 text-sm text-[#68716f]">{{ t('ui.no_prompts_yet') }}</p><ul v-else class="mt-3 divide-y divide-[#edf0ea]"><li v-for="item in usage.prompts" :key="item.id" class="py-3"><p class="whitespace-pre-wrap break-words text-sm font-medium">{{ item.text }}</p><div class="mt-2 flex flex-wrap gap-2 text-xs text-[#68716f]"><span class="rounded bg-[#f5f7f2] px-2 py-1">{{ t('ui.category') }} · {{ item.category }}</span><span v-if="item.intent" class="rounded bg-[#f5f7f2] px-2 py-1">{{ t('ui.intent') }} · {{ item.intent }}</span><span :class="['rounded px-2 py-1', item.isActive ? 'bg-[#edf4e8] text-[#1f5c4d]' : 'bg-[#f5f7f2]']">{{ t(item.isActive ? 'adminUsers.promptTracked' : 'adminUsers.promptUntracked') }}</span></div></li></ul></section></template></div>
    </div></aside></div></Teleport>
</template>
