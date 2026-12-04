<script setup lang="ts">
import { Download, ExternalLink, Eye, FilePenLine, Search, TriangleAlert, X } from 'lucide-vue-next'
import { collectionProviderLabels as providerLabels } from '~/shared/utils/providers'

const { locale, t } = useI18n()

const props = defineProps<{
  runs?: any[]
  brandId: string
  notificationId?: string
  prompts?: any[]
  brandName?: string
  brandDomain?: string
}>()

const emit = defineEmits<{
  optimizePrompt: [promptId: string]
}>()

const prompts = computed(() => props.prompts || [])
const promptById = computed(() => new Map(prompts.value.map((prompt) => [prompt.id, prompt])))
const selectedRunId = ref('')
const search = ref('')
const provider = ref('')
const mentionFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const resultRuns = ref<any[]>([])
const providers = ref<string[]>([])
const loading = ref(false)
const loadError = ref('')
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
let requestId = 0

async function loadResults(resetPage = false) {
  if (resetPage) page.value = 1
  const id = ++requestId
  loading.value = true
  loadError.value = ''
  resultRuns.value = []
  try {
    const result = await $fetch<any>(`/api/brands/${encodeURIComponent(props.brandId)}/results`, {
      query: { page: page.value, pageSize: pageSize.value, search: search.value.trim() || undefined, provider: provider.value || undefined, mentioned: mentionFilter.value || undefined, notificationId: props.notificationId || undefined }
    })
    if (id !== requestId) return
    resultRuns.value = result.runs
    total.value = result.total
    page.value = result.page
    providers.value = result.providers
  } catch (error: any) {
    if (id === requestId) loadError.value = error?.data?.statusMessage || t('ui.unable_to_load_results')
  } finally {
    if (id === requestId) loading.value = false
  }
}

function resetFilters() {
  search.value = ''
  provider.value = ''
  mentionFilter.value = ''
  void loadResults(true)
}

function changePage(nextPage: number) {
  page.value = nextPage
  void loadResults()
}

watch(() => [props.brandId, props.notificationId], () => {
  providers.value = []
  resetFilters()
})
watch(() => props.runs, () => { void loadResults() })
onMounted(() => { void loadResults() })
onBeforeUnmount(() => { requestId++ })

function parseObject(value: unknown) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, any>
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, any> : null
  } catch {
    return null
  }
}

function structuredResult(run: any) {
  for (const candidate of [run.rawResponse, run.answer]) {
    const result = parseObject(candidate)
    if (result && (typeof result.search_query === 'string' || Array.isArray(result.articles) || Array.isArray(result.citations))) return result
  }
  return null
}

const visibleRuns = computed(() => resultRuns.value.map((run) => ({ ...run, structured: structuredResult(run) })))
const selectedRun = computed(() => visibleRuns.value.find((run) => run.id === selectedRunId.value))
const selectedPrompt = computed(() => selectedRun.value ? promptById.value.get(selectedRun.value.promptId) : null)

watch(visibleRuns, (runs) => {
  if (selectedRunId.value && !runs.some((run) => run.id === selectedRunId.value)) closeDrawer()
})

function articlesFor(run: any) {
  const embedded = Array.isArray(run.structured?.articles)
    ? run.structured.articles
    : Array.isArray(run.structured?.citations) ? run.structured.citations : []
  const stored = Array.isArray(run.citations) ? run.citations : []
  const byUrl = new Map<string, any>()
  for (const source of [...stored, ...embedded]) {
    const key = sourceUrl(source) || source.id || `source-${byUrl.size}`
    byUrl.set(key, { ...byUrl.get(key), ...source })
  }
  return [...byUrl.values()]
}

function sourceCount(run: any) {
  return articlesFor(run).length
}

function sourceUrl(article: any) {
  return typeof article?.url === 'string' ? article.url : typeof article?.source_url === 'string' ? article.source_url : ''
}

function articleHref(article: any) {
  const value = sourceUrl(article)
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function sourceHostname(value: string) {
  try {
    const normalized = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`
    return new URL(normalized).hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '')
  } catch {
    return ''
  }
}

function mentionsBrandBrand(article: any) {
  if (!props.brandName?.trim()) return false
  const brand = props.brandName.trim().toLocaleLowerCase()
  return articleBrands(article).some((value) => value.trim().toLocaleLowerCase() === brand)
    || [article?.title, articleSummary(article), articleContent(article)].some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(brand))
}

function isBrandOnExternalSource(article: any) {
  const sourceHost = sourceHostname(sourceUrl(article))
  const brandHost = sourceHostname(props.brandDomain || '')
  return Boolean(sourceHost && brandHost && mentionsBrandBrand(article)
    && sourceHost !== brandHost && !sourceHost.endsWith(`.${brandHost}`))
}

function articleSummary(article: any) {
  return article?.snippet_summary || article?.summary || ''
}

function articleContent(article: any) {
  return article?.content || article?.source_content || ''
}

function articleBrands(article: any): string[] {
  const brands = Array.isArray(article?.mentioned_brands) ? article.mentioned_brands : article?.brands
  return Array.isArray(brands)
    ? brands.filter((brand: unknown): brand is string => typeof brand === 'string' && Boolean(brand.trim()))
    : []
}

function isBrandBrand(brand: string) {
  return Boolean(props.brandName && brand.trim().toLocaleLowerCase() === props.brandName.trim().toLocaleLowerCase())
}

function competitorBrands(run: any): string[] {
  return [...new Set(articlesFor(run).flatMap((article) => articleBrands(article)).filter((brand) => !isBrandBrand(brand)))]
}

function promptTags(run: any) {
  const prompt = promptById.value.get(run.promptId)
  return [prompt?.category, prompt?.intent].filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function reportValue(value: unknown) {
  if (value == null || value === '') return t('ui.no_answer_returned')
  if (typeof value === 'string') return value
  try { return JSON.stringify(value, null, 2) } catch { return String(value) }
}

function exportRunReport(run: any) {
  if (!import.meta.client) return
  const promptText = promptById.value.get(run.promptId)?.text || run.promptId
  const sources = articlesFor(run)
  const reportTitle = `${props.brandName || 'GeoHi'} - ${t('ui.geo_result_report')}`
  const sourceMarkup = sources.length
    ? sources.map((source, index) => `<article class="source"><h3>${index + 1}. ${escapeHtml(source.title || t('ui.untitled_source'))}</h3><p><strong>${escapeHtml(t('ui.source_url'))}</strong> ${escapeHtml(sourceUrl(source) || t('ui.no_source_url'))}</p><p><strong>${escapeHtml(t('ui.article_summary'))}</strong><br>${escapeHtml(articleSummary(source) || t('ui.no_source_summary'))}</p><p><strong>${escapeHtml(t('ui.source_content'))}</strong><br>${escapeHtml(articleContent(source) || t('ui.no_source_content'))}</p><p><strong>${escapeHtml(t('ui.mentioned_brands'))}</strong> ${escapeHtml(articleBrands(source).join(', ') || t('ui.no_brands_detected'))}</p></article>`).join('')
    : `<p class="muted">${escapeHtml(t('ui.no_source_articles'))}</p>`
  const answer = reportValue(run.answer)
  const html = `<!doctype html><html lang="${escapeHtml(locale.value)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(reportTitle)}</title><style>body{margin:0;background:#f8f7f4;color:#17201f;font:15px/1.65 Arial,sans-serif}.page{max-width:900px;margin:0 auto;padding:48px 28px}h1{margin:0 0 8px;font-size:28px}h2{margin:32px 0 12px;border-bottom:1px solid #dfe4dc;padding-bottom:8px;font-size:18px}h3{margin:0 0 8px;font-size:16px}.muted{color:#68716f}.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:24px 0;padding:18px;background:#fff;border:1px solid #e5e6e1}.meta b{display:block;color:#68716f;font-size:11px;text-transform:uppercase;letter-spacing:.08em}.answer,.source{white-space:pre-wrap;background:#fff;border:1px solid #e5e6e1;padding:18px}.source{margin-top:12px}.source p{margin:8px 0;overflow-wrap:anywhere}@media(max-width:600px){.page{padding:28px 16px}.meta{grid-template-columns:1fr}}@media print{body{background:#fff}.page{padding:0}.source,.answer,.meta{break-inside:avoid}}</style></head><body><main class="page"><p class="muted">GeoHi · ${escapeHtml(t('ui.geo_result_report'))}</p><h1>${escapeHtml(props.brandName || 'GeoHi')}</h1><p class="muted">${escapeHtml(t('ui.report_generated_at'))}: ${escapeHtml(new Date().toLocaleString(locale.value))}</p><div class="meta"><div><b>${escapeHtml(t('ui.prompt'))}</b>${escapeHtml(promptText)}</div><div><b>${escapeHtml(t('ui.channel'))}</b>${escapeHtml(providerLabels[run.provider] || run.provider)}</div><div><b>${escapeHtml(t('ui.request_time'))}</b>${escapeHtml(new Date(run.ranAt).toLocaleString(locale.value))}</div><div><b>${escapeHtml(t('ui.mention_status'))}</b>${escapeHtml(run.mentioned ? t('ui.mentioned') : t('ui.not_mentioned'))}</div><div><b>${escapeHtml(t('ui.position'))}</b>${escapeHtml(run.position ?? '—')}</div><div><b>${escapeHtml(t('ui.citations'))}</b>${escapeHtml(String(sources.length))}</div></div><h2>${escapeHtml(t('ui.model_response'))}</h2><div class="answer">${escapeHtml(answer)}</div><h2>${escapeHtml(t('ui.source_articles'))}</h2>${sourceMarkup}</main></body></html>`
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const safeName = String(props.brandName || 'geohi').replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-').replace(/^-|-$/g, '') || 'geohi'
  link.href = url
  link.download = `${safeName}-geo-report-${new Date(run.ranAt || Date.now()).toISOString().slice(0, 10)}.html`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function closeDrawer() {
  selectedRunId.value = ''
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && selectedRunId.value) closeDrawer()
}

let previousBodyOverflow = ''
watch(() => Boolean(selectedRunId.value), (isOpen) => {
  if (!import.meta.client) return
  if (isOpen) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = previousBodyOverflow
  }
})

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (selectedRunId.value) document.body.style.overflow = previousBodyOverflow
})
</script>

<template>
  <section class="border border-[#e5e6e1] bg-white">
    <form class="flex flex-wrap items-end gap-3 border-b border-[#e5e6e1] p-4" @submit.prevent="loadResults(true)">
      <label class="min-w-[220px] flex-1 text-xs font-medium text-[#68716f]">
        {{ t('ui.prompt') }}
        <span class="relative mt-1.5 block">
          <Search class="absolute left-3 top-2.5 h-4 w-4 text-[#9ba39f]" />
          <input v-model="search" type="search" :placeholder="t('ui.search_result_prompts')" class="w-full border border-[#dfe4dc] py-2 pl-9 pr-3 text-sm text-[#34413b]" />
        </span>
      </label>
      <label class="text-xs font-medium text-[#68716f]">
        {{ t('ui.channel') }}
        <select v-model="provider" class="mt-1.5 block w-44 border border-[#dfe4dc] bg-white px-3 py-2 text-sm text-[#34413b]" @change="loadResults(true)">
          <option value="">{{ t('ui.all_channels') }}</option>
          <option v-for="id in providers" :key="id" :value="id">{{ providerLabels[id] || id }}</option>
        </select>
      </label>
      <label class="text-xs font-medium text-[#68716f]">
        {{ t('ui.mention_status') }}
        <select v-model="mentionFilter" class="mt-1.5 block border border-[#dfe4dc] bg-white px-3 py-2 text-sm text-[#34413b]" @change="loadResults(true)">
          <option value="">{{ t('ui.all_mention_statuses') }}</option>
          <option value="true">{{ t('ui.mentioned') }}</option>
          <option value="false">{{ t('ui.not_mentioned') }}</option>
        </select>
      </label>
      <button type="submit" class="bg-[#1f5c4d] px-4 py-2 text-sm font-semibold text-white">{{ t('ui.search_results') }}</button>
      <button type="button" class="border border-[#dfe4dc] px-4 py-2 text-sm text-[#68716f]" @click="resetFilters">{{ t('ui.reset_filters') }}</button>
    </form>
    <p v-if="loading" role="status" class="p-8 text-center text-sm text-[#68716f]">{{ t('ui.loading_results') }}</p>
    <div v-else-if="loadError" role="alert" class="p-8 text-center text-sm text-[#b45344]">{{ loadError }} <button type="button" class="ml-2 underline" @click="loadResults()">{{ t('ui.retry') }}</button></div>
    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-[1280px] table-fixed text-left text-sm">
        <thead class="border-b border-[#e5e6e1] bg-[#fafbf9] text-xs font-semibold text-[#68716f]">
          <tr>
            <th class="w-40 px-4 py-3">{{ t('ui.request_time') }}</th>
            <th class="w-32 px-4 py-3">{{ t('ui.channel') }}</th>
            <th class="px-4 py-3">{{ t('ui.prompt') }}</th>
            <th class="w-24 px-4 py-3">{{ t('ui.mentioned') }}</th>
            <th class="w-20 px-4 py-3">{{ t('ui.position') }}</th>
            <th class="w-40 px-4 py-3">{{ t('ui.competitors') }}</th>
            <th class="w-20 px-4 py-3">{{ t('ui.citations') }}</th>
            <th class="w-32 px-4 py-3">{{ t('ui.tags') }}</th>
            <th class="w-20 px-4 py-3">{{ t('ui.actions') }}</th>
          </tr>
        </thead>
        <tbody v-if="visibleRuns.length" class="divide-y divide-[#edf0ea]">
          <tr v-for="run in visibleRuns" :key="run.id" class="align-top transition hover:bg-[#fafbf9]">
            <td class="px-4 py-4 text-xs leading-5 text-[#68716f]">{{ new Date(run.ranAt).toLocaleString(locale.value) }}</td>
            <td class="px-4 py-4"><span class="inline-flex rounded-full bg-[#edf4e8] px-2.5 py-1 text-xs font-semibold text-[#1f5c4d]">{{ providerLabels[run.provider] || run.provider }}</span></td>
            <td class="px-4 py-4"><p class="line-clamp-3 break-words text-sm leading-5 text-[#34413b]">{{ promptById.get(run.promptId)?.text || run.promptId }}</p></td>
            <td class="px-4 py-4"><span :class="['inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', run.mentioned ? 'bg-[#e7f1e8] text-[#277052]' : 'bg-[#f4f1ed] text-[#7c6d5d]']">{{ run.mentioned ? t('ui.mentioned') : t('ui.not_mentioned') }}</span></td>
            <td class="px-4 py-4 text-sm text-[#34413b]">{{ run.position ?? '—' }}</td>
            <td class="px-4 py-4"><span class="line-clamp-2 text-xs leading-5 text-[#68716f]">{{ competitorBrands(run).join('、') || '—' }}</span></td>
            <td class="px-4 py-4 text-sm text-[#34413b]">{{ sourceCount(run) || '—' }}</td>
            <td class="px-4 py-4"><span class="line-clamp-2 text-xs leading-5 text-[#68716f]">{{ promptTags(run).join(' · ') || '—' }}</span></td>
            <td class="px-4 py-4"><div class="flex flex-col items-start gap-2"><button type="button" class="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#dfe4dc] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#68716f] hover:border-[#9ab36e] hover:bg-[#f7faf4] hover:text-[#1f5c4d]" @click="selectedRunId = run.id"><Eye class="h-3.5 w-3.5" />{{ t('ui.view') }}</button><button type="button" class="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#dfe4dc] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#68716f] hover:border-[#9ab36e] hover:bg-[#f7faf4] hover:text-[#1f5c4d]" :title="t('ui.export_geo_report')" @click="exportRunReport(run)"><Download class="h-3.5 w-3.5" />{{ t('ui.export_report') }}</button><button v-if="!run.mentioned" type="button" class="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#dfe4dc] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#68716f] hover:border-[#9ab36e] hover:bg-[#f7faf4] hover:text-[#1f5c4d]" :title="t('ui.optimize_unmentioned_prompt')" @click="emit('optimizePrompt', run.promptId)"><FilePenLine class="h-3.5 w-3.5" />{{ t('ui.optimize_prompt') }}</button></div></td>
          </tr>
        </tbody>
      </table>
      <p v-if="!visibleRuns.length" class="p-8 text-center text-sm text-[#9ba39f]">{{ t('ui.no_matching_results') }}</p>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e6e1] p-4 text-sm text-[#68716f]">
      <span aria-live="polite">{{ t('ui.results_total', { count: total }) }}</span>
      <div class="flex flex-wrap items-center gap-3">
        <label class="flex items-center gap-2">{{ t('ui.results_page_size') }}
          <select v-model="pageSize" class="border border-[#dfe4dc] bg-white px-2 py-1.5" :disabled="loading" @change="loadResults(true)">
            <option v-for="size in [10, 20, 50, 100]" :key="size" :value="size">{{ size }}</option>
          </select>
        </label>
        <button type="button" class="border border-[#dfe4dc] px-3 py-1.5 disabled:opacity-40" :disabled="loading || !!loadError || page <= 1" @click="changePage(page - 1)">{{ t('ui.previous_page') }}</button>
        <span>{{ t('ui.results_page', { page, pages: pageCount }) }}</span>
        <button type="button" class="border border-[#dfe4dc] px-3 py-1.5 disabled:opacity-40" :disabled="loading || !!loadError || page >= pageCount" @click="changePage(page + 1)">{{ t('ui.next_page') }}</button>
      </div>
    </div>
  </section>

  <Transition name="geo-drawer">
    <div v-if="selectedRun" class="fixed inset-0 z-40">
      <button
        type="button"
        class="absolute inset-0 h-full w-full bg-[#17201f]/40"
        :aria-label="t('ui.close')"
        @click="closeDrawer"
      ></button>
      <aside
        role="dialog"
        aria-modal="true"
        :aria-label="t('ui.prompt_result_details')"
        class="geo-drawer-panel absolute inset-y-0 right-0 z-10 flex w-full max-w-2xl flex-col bg-[#f8f7f4] shadow-2xl"
      >
        <header class="border-b border-[#e5e6e1] bg-white px-5 py-4 sm:px-7">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <p class="text-xs font-semibold uppercase tracking-[.14em] text-[#568167]">{{ providerLabels[selectedRun.provider] || selectedRun.provider }}</p>
              <h2 class="mt-2 text-lg font-semibold leading-7 text-[#17201f]">{{ selectedPrompt?.text || selectedRun.promptId }}</h2>
              <time class="mt-1 block text-xs text-[#8b9290]">{{ new Date(selectedRun.ranAt).toLocaleString(locale.value) }}</time>
            </div>
            <button
              type="button"
              class="grid h-9 w-9 shrink-0 place-items-center border border-[#e5e6e1] text-[#68716f] transition hover:bg-[#f5f7f2] hover:text-[#17201f]"
              :aria-label="t('ui.close')"
              :title="t('ui.close')"
              @click="closeDrawer"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </header>

        <div class="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          <div v-if="articlesFor(selectedRun).length" class="divide-y divide-[#edf0ea] border border-[#e5e6e1] bg-white">
            <article v-for="(article, index) in articlesFor(selectedRun)" :key="sourceUrl(article) || `${selectedRun.id}-${article.rank || index}`" :class="['p-4 sm:p-5', isBrandOnExternalSource(article) ? 'bg-[#fff8e8]' : 'bg-white']">
              <div v-if="isBrandOnExternalSource(article)" class="mb-4 flex items-start gap-2 border border-[#e6c66c] bg-[#fff2c9] px-3 py-2.5 text-xs leading-5 text-[#6f5312]">
                <TriangleAlert class="mt-0.5 h-4 w-4 shrink-0" />
                <span>{{ t('ui.brand_on_external_source') }}</span>
              </div>
              <h3 class="text-sm font-semibold leading-6 text-[#34413b]"><BrandHighlight :text="article.title || t('ui.untitled_source')" :brand-name="brandName" /></h3>

              <div class="mt-4">
                <p class="text-[10px] font-semibold uppercase tracking-[.12em] text-[#9ba39f]">{{ t('ui.article_summary') }}</p>
                <p class="mt-1 text-sm leading-6 text-[#4d5a55]"><BrandHighlight :text="articleSummary(article) || t('ui.no_source_summary')" :brand-name="brandName" /></p>
              </div>

              <div class="mt-4">
                <p class="text-[10px] font-semibold uppercase tracking-[.12em] text-[#9ba39f]">{{ t('ui.source_url') }}</p>
                <a v-if="articleHref(article)" :href="articleHref(article)" target="_blank" rel="noopener noreferrer" :class="['mt-1 inline-flex max-w-full items-start gap-1.5 break-all text-sm leading-6 hover:text-[#173f35]', isBrandOnExternalSource(article) ? 'font-semibold text-[#8a5b00]' : 'text-[#1f5c4d]']">
                  <span>{{ sourceUrl(article) }}</span>
                  <ExternalLink class="mt-1 h-3.5 w-3.5 shrink-0" />
                </a>
                <p v-else :class="['mt-1 break-all text-sm leading-6', isBrandOnExternalSource(article) ? 'font-semibold text-[#8a5b00]' : 'text-[#68716f]']">{{ sourceUrl(article) || t('ui.no_source_url') }}</p>
              </div>

              <div class="mt-4">
                <p class="text-[10px] font-semibold uppercase tracking-[.12em] text-[#9ba39f]">{{ t('ui.source_content') }}</p>
                <p class="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#4d5a55]"><BrandHighlight :text="articleContent(article) || t('ui.no_source_content')" :brand-name="brandName" /></p>
              </div>

              <div class="mt-4">
                <p class="text-[10px] font-semibold uppercase tracking-[.12em] text-[#9ba39f]">{{ t('ui.mentioned_brands') }}</p>
                <div v-if="articleBrands(article).length" class="mt-2 flex flex-wrap gap-1.5">
                  <span v-for="brand in articleBrands(article)" :key="brand" :class="['rounded-full px-2.5 py-1 text-xs font-medium', isBrandBrand(brand) ? 'bg-[#e7f1e8] text-[#277052]' : 'bg-[#f2f3f0] text-[#68716f]']">{{ brand }}</span>
                </div>
                <p v-else class="mt-1 text-sm text-[#9ba39f]">{{ t('ui.no_brands_detected') }}</p>
              </div>
            </article>
          </div>
          <p v-else class="border border-dashed border-[#cbd7c4] bg-white p-8 text-center text-sm leading-6 text-[#8b9290]">{{ t('ui.no_source_articles') }}</p>
        </div>
      </aside>
    </div>
  </Transition>
</template>

<style scoped>
.geo-drawer-enter-active,
.geo-drawer-leave-active { transition: opacity .2s ease; }
.geo-drawer-enter-from,
.geo-drawer-leave-to { opacity: 0; }
.geo-drawer-enter-active .geo-drawer-panel,
.geo-drawer-leave-active .geo-drawer-panel { transition: transform .24s ease; }
.geo-drawer-enter-from .geo-drawer-panel,
.geo-drawer-leave-to .geo-drawer-panel { transform: translateX(100%); }
@media (prefers-reduced-motion: reduce) {
  .geo-drawer-enter-active,
  .geo-drawer-leave-active,
  .geo-drawer-enter-active .geo-drawer-panel,
  .geo-drawer-leave-active .geo-drawer-panel { transition-duration: 0s; }
}
</style>
