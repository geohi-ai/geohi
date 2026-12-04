<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
import { ArrowLeft, ArrowRight, Bell, CircleAlert, CircleCheck, Info, LoaderCircle } from 'lucide-vue-next'

const route = useRoute()
usePageSeo(() => ({ title: `${t('ui.notification')} | GeoHi`, description: t('ui.notification'), indexable: false }))
const item = ref<any>(null)
const loading = ref(true)
const error = ref('')
const icon = computed(() => item.value?.type === 'success' ? CircleCheck : item.value?.type === 'warning' || item.value?.type === 'error' ? CircleAlert : Info)
const iconClass = computed(() => item.value?.type === 'success' ? 'bg-[#e7f1e8] text-[#277052]' : item.value?.type === 'warning' || item.value?.type === 'error' ? 'bg-[#fdf0e8] text-[#b45344]' : 'bg-[#eaf0f1] text-[#35636a]')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await $fetch<any>(`/api/notifications/${route.params.id}`)
    item.value = result.notification
    if (!item.value.readAt) {
      await $fetch(`/api/notifications/${item.value.id}`, { method: 'PATCH', body: { read: true } })
      item.value.readAt = new Date().toISOString()
    }
  } catch (e: any) {
    if (e?.statusCode === 401) return navigateTo(localePath('/login'))
    error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_notification')
  } finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <main class="min-h-screen bg-[#f8f7f4] px-5 py-10 text-[#1d2925] sm:px-8">
    <div class="mx-auto max-w-3xl">
      <NuxtLinkLocale to="/dashboard" class="inline-flex items-center gap-2 text-sm font-medium text-[#68716f] hover:text-[#1f5c4d]"><ArrowLeft class="h-4 w-4" />{{ $t('ui.back_to_dashboard') }}</NuxtLinkLocale>
      <div v-if="loading" class="mt-8 flex items-center gap-2 text-sm text-[#68716f]"><LoaderCircle class="h-4 w-4 animate-spin" />{{ $t('ui.loading_notification') }}</div>
      <div v-else-if="error" class="mt-8 rounded-xl border border-[#ead8d2] bg-white p-6 text-sm text-[#b45344]">{{ error }}</div>
      <article v-else-if="item" class="mt-8 rounded-xl border border-[#e5e6e1] bg-white p-6 shadow-sm sm:p-9">
        <div class="flex items-start gap-4"><div :class="['grid h-11 w-11 shrink-0 place-items-center rounded-full', iconClass]"><component :is="icon" class="h-5 w-5" /></div><div class="min-w-0"><p class="text-xs font-semibold uppercase tracking-wide text-[#9ba39f]">{{ $t('ui.notification') }}</p><h1 class="mt-1 text-2xl font-semibold tracking-tight">{{ item.title }}</h1><p class="mt-2 text-xs text-[#9ba39f]">{{ new Date(item.createdAt).toLocaleString(locale) }}</p></div></div>
        <div class="mt-8 flex gap-3 border-t border-[#eef0eb] pt-7"><Bell class="mt-0.5 h-4 w-4 shrink-0 text-[#9ab36e]" /><p class="whitespace-pre-wrap text-sm leading-7 text-[#4d5a55]">{{ item.body }}</p></div>
        <NuxtLinkLocale v-if="item.data?.kind === 'collection_results' && item.data?.brandId" :to="{ path: '/dashboard', query: { notificationId: item.id, tab: 'results' } }" class="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#17483c]"><span>{{ $t('ui.open_collection_results') }}</span><ArrowRight class="h-4 w-4" /></NuxtLinkLocale>
      </article>
    </div>
  </main>
</template>
