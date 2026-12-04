<script setup lang="ts">
import { Activity, ArrowLeftRight, BarChart3, CalendarClock, Check, ChevronDown, ChevronRight, Clipboard, Copy, Download, ExternalLink, FilePenLine, FileText, FolderKanban, Github, Globe2, Home, KeyRound, LayoutDashboard, LogOut, MailPlus, MessageCircle, MessageSquareText, Pencil, Plus, RefreshCw, Search, Send, Settings, ShieldCheck, Sparkles, Target, Trash2, Users, X } from 'lucide-vue-next'
import NotificationBell from '~/components/NotificationBell.vue'
import geohiIcon from '~/assets/img/geohi-icon.png'
import { collectionProviderLabels } from '~/shared/utils/providers'
const { t, locale } = useI18n()
usePageSeo(() => ({ title: `${t('common.openDashboard')} | GeoHi`, description: t('ui.track_the_questions_changes_and_sources_that_shape_ai_answers'), indexable: false }))
const localePath = useLocalePath()
const route = useRoute()
type Tab = 'overview' | 'results' | 'prompts' | 'llms' | 'geo-check' | 'competitors' | 'content' | 'automation' | 'users' | 'activation-codes' | 'admin'
const auth = useAuthClient(); const focusNotificationId = ref(String(route.query.notificationId || '')); const tab = ref<Tab>(focusNotificationId.value || route.query.tab === 'results' ? 'results' : route.query.tab === 'competitors' ? 'competitors' : route.query.tab === 'automation' ? 'automation' : route.query.tab === 'activation-codes' ? 'activation-codes' : 'overview'); const loading = ref(true); const error = ref(''); const saving = ref(false); const savingPromptId = ref(''); const brandId = ref('')
const config = useRuntimeConfig()
const socialLinks = [
  { key: 'discord', icon: MessageCircle, url: config.public.socialLinks.discord },
  { key: 'github', icon: Github, url: config.public.socialLinks.github },
  { key: 'telegram', icon: Send, url: config.public.socialLinks.telegram }
]
const accountOpen = ref(false)
const data = ref<any>({ brands: [], metrics: {}, snapshots: [], prompts: [] }); const promptSearch = ref(''); const promptCategory = ref('all'); const promptLibraryPrompts = ref<any[]>([]); const promptLibraryTotal = ref(0); const promptLibraryPage = ref(1); const promptLibraryPageSize = ref(10); const promptLibraryPageCount = computed(() => Math.max(1, Math.ceil(promptLibraryTotal.value / promptLibraryPageSize.value))); const promptLibraryLoading = ref(false); const trackedPrompts = ref<any[]>([]); const trackedPromptTotal = ref(0); const trackedPromptPage = ref(1); const trackedPromptPageSize = ref(10); const trackedPromptPageCount = computed(() => Math.max(1, Math.ceil(trackedPromptTotal.value / trackedPromptPageSize.value))); const trackedPromptLoading = ref(false); const selectedRunPromptIds = ref<string[]>([]); const loadedPromptBrandId = ref(''); const showPrompt = ref(false)
const showOnboarding = ref(false); const onboardingStep = ref(2); const onboardingSaving = ref(false); const onboardingError = ref(''); const onboardingSuggestions = ref<any[]>([])
const suggestionsByBrand = useState<Record<string, any[]>>('prompt-suggestions-by-brand', () => ({}))
const onboardingAnalyzing = ref(false)
const onboardingBrandId = ref('')
const pendingSuggestions = new Map<string, Promise<any[]>>()
const onboardingForm = reactive({ brandName: '', domain: '' })
const needsSetup = computed(() => !data.value.brands.length || (import.meta.client && localStorage.getItem('geohi-onboarding-skipped') === '1'))
const adminData = ref<any>({ brands: [], channels: [] })
const customerUsers = ref<any[]>([])
const targetCustomerId = ref('')
const targetCustomerBrandId = ref('')
const collectionProviders = ref<Array<{ id: string }>>([])
const selectedProviders = ref<string[]>([])
type CollectionScheduleInput = {
  name: string
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string
  weekday: string
  timezone: string
  memberId: string
  providerIds: string[]
  promptScope: 'tracked' | 'all'
}
type CollectionSchedule = CollectionScheduleInput & {
  id: string
  enabled: boolean
  nextRun: string | null
  lastRun: string | null
  lastStatus: 'success' | 'pending' | 'failed'
}
const schedules = ref<CollectionSchedule[]>([])
const scheduleForm = reactive<CollectionScheduleInput>({
  name: '', frequency: 'weekly', time: '09:00', weekday: '1', timezone: 'Asia/Shanghai',
  memberId: '', providerIds: [], promptScope: 'tracked'
})
const scheduleWeekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const planCadence = computed<CollectionScheduleInput['frequency']>(() => {
  const plan = String(data.value.user?.plan || 'free').toLowerCase()
  if (['growth', 'scale', 'enterprise'].includes(plan)) return 'daily'
  if (plan === 'starter') return 'weekly'
  return 'monthly'
})
const scheduleLoading = ref(false)
const scheduleSaving = ref(false)
const scheduleError = ref('')
const scheduleSuccess = ref('')
const editingScheduleId = ref('')
let scheduleView = 0
const visibilityPeriod = ref<'day' | 'week' | 'month'>('day')
const visibilityPeriods = ['day', 'week', 'month'] as const
const llmsForm = reactive({ url: '', type: 'saas' }); const llmsContent = ref(''); const llmsLoading = ref(false); const llmsError = ref(''); const copied = ref(false); const collecting = ref(false); const collectError = ref(''); const collectSuccess = ref(''); const collectionJobId = ref(''); let collectionPollTimer: ReturnType<typeof setTimeout> | undefined
const promptForm = reactive({ text: '', category: 'general', intent: '' })
const competitorWebsites = ref<string[]>([]); const competitorWebsiteInput = ref(''); const competitorAnalysis = ref<any>({ competitors: [] }); const competitorLoading = ref(false); const competitorSaving = ref(false); const competitorSaveElapsed = ref(0); let competitorSaveTimer: ReturnType<typeof setInterval> | undefined; const competitorError = ref(''); const competitorSuccess = ref('')
const competitorAnalyzingWebsite = ref('')
const contentDrafts = ref<any[]>([]); const contentDraftTotal = ref(0); const contentDraftPage = ref(1); const contentDraftPageSize = ref(20); const contentDraftLocale = ref(''); const contentLoading = ref(false); const contentGenerating = ref(false); const contentSaving = ref(false); const contentError = ref(''); const contentSuccess = ref(''); const contentPromptId = ref(''); const contentEditorBody = ref(''); const contentBody = ref(''); const contentDraftId = ref(''); const selectedContentDraft = ref<any>(null); const contentDrawerOpen = ref(false); const contentProgressElapsed = ref(0); let contentProgressTimer: ReturnType<typeof setInterval> | undefined; const copiedDraftId = ref('')
const deletingContentDraftId = ref('')
const contentLanguage = ref<string>(locale.value)
const geoCheckUrl = ref(''); const geoCheckReport = ref<any>(null); const geoCheckLoading = ref(false); const geoCheckError = ref('')
const contentLanguages = [
  { value: 'zh', label: '简体中文' },
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'es', label: 'Español' },
  { value: 'pt', label: 'Português' },
  { value: 'ar', label: 'العربية' }
]
const contentDraftPageCount = computed(() => Math.max(1, Math.ceil(contentDraftTotal.value / contentDraftPageSize.value)))
function contentLanguageLabel(language: string) {
  return contentLanguages.find((item) => item.value === language)?.label || language
}
const contentPrompts = computed(() => {
  const runs = Array.isArray(data.value.runs) ? data.value.runs : []
  const grouped = new Map<string, any[]>()
  for (const run of runs) {
    const list = grouped.get(run.promptId) || []
    list.push(run)
    grouped.set(run.promptId, list)
  }
  return data.value.prompts.map((prompt: any) => {
    const promptRuns = grouped.get(prompt.id) || []
    if (!promptRuns.length) return { ...prompt, status: 'unused', latestAt: 0 }
    const latestTime = Math.max(...promptRuns.map((run) => new Date(run.ranAt).getTime() || 0))
    const latestRuns = promptRuns.filter((run) => (new Date(run.ranAt).getTime() || 0) === latestTime)
    return { ...prompt, status: latestRuns.some((run) => run.mentioned) ? 'mentioned' : 'unmentioned', latestAt: latestTime }
  }).sort((a: any, b: any) => b.latestAt - a.latestAt)
})
type ContentPromptStatus = 'all' | 'unmentioned' | 'mentioned' | 'unused'
const contentPromptFilter = ref<ContentPromptStatus>('all')
const contentPromptFilters = computed(() => [
  { value: 'all' as const, label: t('ui.content_prompt_filter_all'), count: contentPrompts.value.length },
  { value: 'unmentioned' as const, label: t('ui.content_prompt_status_unmentioned'), count: contentPrompts.value.filter((item: any) => item.status === 'unmentioned').length },
  { value: 'mentioned' as const, label: t('ui.content_prompt_status_mentioned'), count: contentPrompts.value.filter((item: any) => item.status === 'mentioned').length },
  { value: 'unused' as const, label: t('ui.content_prompt_status_unused'), count: contentPrompts.value.filter((item: any) => item.status === 'unused').length }
])
const filteredContentPrompts = computed(() => contentPromptFilter.value === 'all' ? contentPrompts.value : contentPrompts.value.filter((item: any) => item.status === contentPromptFilter.value))
const selectedContentPrompt = computed(() => contentPrompts.value.find((item: any) => item.id === contentPromptId.value))
const contentProgressStage = computed(() => Math.min(2, Math.floor(contentProgressElapsed.value / 7)))
function contentRequestError(error: any, fallback: string) {
  const message = error?.data?.statusMessage || error?.data?.error || error?.data?.message || error?.statusMessage || error?.message || fallback
  const details = [error?.data?.code, error?.data?.stage ? `stage: ${error.data.stage}` : '', error?.data?.requestId ? `request: ${error.data.requestId}` : ''].filter(Boolean)
  return `${message}${details.length ? ` (${details.join(', ')})` : ''}`
}
const competitorSaveStage = computed(() => Math.min(2, Math.floor(competitorSaveElapsed.value / 8)))
function competitorSource(source: any) {
  const url = typeof source === 'string' ? source : source?.url || source?.href || ''
  const label = typeof source === 'string' ? source : source?.title || source?.domain || url
  try { const parsed = new URL(url); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); return { url: parsed.href, label: String(label || parsed.hostname) } } catch { return { url: '', label: String(label || '') } }
}
function normalizeCompetitorAnalysis(result: any) {
  const competitors = Array.isArray(result?.competitors) ? result.competitors.map((item: any) => {
    const competitor = { ...item }
    delete competitor.mentionRate
    delete competitor.keywords
    return competitor
  }) : []
  return { ...result, competitors }
}
const supplementModalOpen = ref(false); const supplementLoading = ref(false); const supplementSaving = ref(false); const supplementError = ref(''); const supplementSuggestions = ref<any[]>([])
const nav = computed(() => [{ label: t('dashboard.nav.0'), value: 'overview', icon: LayoutDashboard }, { label: t('ui.geo_results'), value: 'results', icon: MessageSquareText }, { label: t('ui.geo_check'), value: 'geo-check', icon: ShieldCheck }, { label: t('dashboard.nav.1'), value: 'prompts', icon: Target }, { label: t('dashboard.nav.2'), value: 'llms', icon: FileText }, { label: t('dashboard.nav.3'), value: 'competitors', icon: ArrowLeftRight }, { label: t('ui.content_optimization'), value: 'content', icon: FilePenLine }, ...(data.value.isAdmin ? [{ label: t('ui.automation_collection'), value: 'automation', icon: CalendarClock }, { label: t('adminUsers.title'), value: 'users', icon: Users }, { label: t('activationCodes.title'), value: 'activation-codes', icon: KeyRound }, { label: t('dashboard.nav.5'), value: 'admin', icon: Settings }] : [])])
const selectedBrand = computed(() => data.value.brands.find((item: any) => item.id === brandId.value)); const allCategories = computed(() => [...new Set(data.value.prompts.map((item: any) => item.category))]); const filteredLibraryPrompts = computed(() => promptLibraryPrompts.value); const trackedPromptCount = computed(() => data.value.prompts.filter((item: any) => item.isActive).length); const selectedRunPromptCount = computed(() => selectedRunPromptIds.value.filter((id) => data.value.prompts.some((item: any) => item.id === id && item.isActive)).length)
const accountInitials = computed(() => String(data.value.user?.name || data.value.user?.email || '?').trim().split(/\s+/).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase())
const accountCreatedAt = computed(() => data.value.user?.createdAt ? new Date(data.value.user.createdAt).toLocaleDateString(locale.value, { year: 'numeric', month: 'short', day: 'numeric' }) : '')
const targetCustomer = computed(() => customerUsers.value.find((item: any) => item.id === targetCustomerId.value))
const targetCustomerBrands = computed(() => targetCustomer.value?.brands || [])
const providerMentionRates = computed(() => {
  const runs = data.value.runs || []
  const providers = [...new Set([...collectionProviders.value.map((item) => item.id), ...runs.map((run: any) => run.provider)])].filter(Boolean)
  return providers.map((id) => {
    const providerRuns = runs.filter((run: any) => run.provider === id)
    const mentions = providerRuns.filter((run: any) => run.mentioned).length
    return { id, name: collectionProviderLabels[id] || id, rate: providerRuns.length ? Math.round(mentions / providerRuns.length * 100) : null, mentions, total: providerRuns.length }
  })
})
const visibilityPoints = computed(() => {
  const buckets = new Map<string, { timestamp: number, score: number, count: number }>()
  for (const snapshot of data.value.snapshots || []) {
    const captured = new Date(snapshot.capturedAt)
    if (Number.isNaN(captured.getTime())) continue
    const date = new Date(Date.UTC(captured.getUTCFullYear(), captured.getUTCMonth(), captured.getUTCDate()))
    if (visibilityPeriod.value === 'week') date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
    if (visibilityPeriod.value === 'month') date.setUTCDate(1)
    const key = date.toISOString().slice(0, 10)
    const current = buckets.get(key) || { timestamp: date.getTime(), score: 0, count: 0 }
    current.score += Number(snapshot.score) || 0
    current.count++
    buckets.set(key, current)
  }
  return [...buckets.values()].sort((a, b) => a.timestamp - b.timestamp).map((item) => ({ ...item, score: Math.max(0, Math.min(100, Math.round(item.score / item.count))), label: new Date(item.timestamp).toLocaleDateString(locale.value, visibilityPeriod.value === 'month' ? { year: 'numeric', month: 'short', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' }) }))
})
const visibilityLine = computed(() => visibilityPoints.value.map((point, index) => `${visibilityPoints.value.length < 2 ? 50 : index / (visibilityPoints.value.length - 1) * 100},${100 - point.score}`).join(' '))
watch(() => selectedBrand.value?.id, () => { llmsForm.url = selectedBrand.value?.domain || ''; llmsContent.value = ''; llmsError.value = ''; copied.value = false; geoCheckUrl.value = selectedBrand.value?.domain || ''; geoCheckReport.value = null; geoCheckError.value = '' })
const activityCalendar = computed(() => {
  const today = new Date()
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const endDate = new Date(end)
  const endSunday = end - endDate.getUTCDay() * 86400000
  const start = endSunday - 52 * 7 * 86400000
  const counts = new Map<string, number>()
  for (const day of data.value.activity || []) counts.set(day.date, Number(day.count))
  const days = Array.from({ length: 53 * 7 }, (_, index) => {
    const date = new Date(start + index * 86400000)
    const key = date.toISOString().slice(0, 10)
    const count = counts.get(key) || 0
    return { key, count, future: date.getTime() > end, label: date.toLocaleDateString(locale.value, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }), month: date.getUTCDate() <= 7 ? date.toLocaleDateString(locale.value, { month: 'short', timeZone: 'UTC' }) : '', level: count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4 }
  })
  return Array.from({ length: 53 }, (_, week) => days.slice(week * 7, week * 7 + 7))
})
const mentionedActivityCount = computed(() => (data.value.activity || []).reduce((total: number, day: any) => total + (Number(day.count) || 0), 0))
const mentionedWebsites = computed(() => {
  const seen = new Set<string>()
  const websites: Array<{ url: string, label: string }> = []
  const brandName = String(selectedBrand.value?.name || '').trim().toLocaleLowerCase()
  const brandDomain = String(selectedBrand.value?.domain || '').replace(/^https?:\/\//i, '').split('/')[0].replace(/^www\./i, '').toLocaleLowerCase()
  const brandTerms = [brandName, brandDomain].filter((term) => term.length >= 2)
  const containsBrandTerm = (value: unknown) => {
    const text = String(value || '').toLocaleLowerCase()
    return brandTerms.some((term) => text.includes(term))
  }
  for (const run of data.value.runs || []) {
    if (!run.mentioned || !Array.isArray(run.citations)) continue
    for (const citation of run.citations) {
      const source = competitorSource(citation)
      if (!source.url || seen.has(source.url)) continue
      let sourceHost = ''
      try { sourceHost = new URL(source.url).hostname.replace(/^www\./i, '').toLocaleLowerCase() } catch {}
      const isOwnedDomain = Boolean(brandDomain && (sourceHost === brandDomain || sourceHost.endsWith(`.${brandDomain}`)))
      if (!isOwnedDomain && !containsBrandTerm(run.answer) && !containsBrandTerm(citation.title)) continue
      seen.add(source.url)
      websites.push(source)
    }
  }
  return websites
})
const mentionedWebsitePage = ref(1)
const mentionedWebsitePageSize = 5
const mentionedWebsitePageCount = computed(() => Math.max(1, Math.ceil(mentionedWebsites.value.length / mentionedWebsitePageSize)))
const pagedMentionedWebsites = computed(() => mentionedWebsites.value.slice((mentionedWebsitePage.value - 1) * mentionedWebsitePageSize, mentionedWebsitePage.value * mentionedWebsitePageSize))
watch(() => [brandId.value, mentionedWebsites.value.length], () => { mentionedWebsitePage.value = 1 })
async function loadSuggestions(forBrandId: string) {
  if (suggestionsByBrand.value[forBrandId]) return suggestionsByBrand.value[forBrandId]
  if (!pendingSuggestions.has(forBrandId)) {
    pendingSuggestions.set(forBrandId, $fetch<any>(`/api/brands/${forBrandId}/prompt-suggestions`).then((result) => {
      suggestionsByBrand.value[forBrandId] = result.suggestions || []
      return suggestionsByBrand.value[forBrandId]
    }).finally(() => pendingSuggestions.delete(forBrandId)))
  }
  return pendingSuggestions.get(forBrandId)!
}
async function loadCompetitorMonitor(forBrandId = brandId.value) {
  if (!forBrandId) return
  competitorLoading.value = true; competitorError.value = ''
  try {
    const result = await $fetch<any>(`/api/brands/${forBrandId}/competitor-monitor`)
    if (brandId.value !== forBrandId) return
    competitorWebsites.value = Array.isArray(result.websites) ? result.websites : []
    competitorAnalysis.value = normalizeCompetitorAnalysis(result)
  } catch (e: any) {
    if (brandId.value === forBrandId) competitorError.value = e?.data?.statusMessage || e?.message || t('ui.competitor_monitor_load_failed')
  } finally { if (brandId.value === forBrandId) competitorLoading.value = false }
}
async function loadContentDrafts(forBrandId = brandId.value, resetPage = false) {
  if (!forBrandId) return
  if (resetPage) contentDraftPage.value = 1
  contentLoading.value = true; contentError.value = ''
  try {
    const result = await $fetch<any>(`/api/brands/${forBrandId}/content-optimization`, {
      query: { page: contentDraftPage.value, pageSize: contentDraftPageSize.value, locale: contentDraftLocale.value || undefined }
    })
    if (brandId.value === forBrandId) {
      contentDrafts.value = Array.isArray(result) ? result : Array.isArray(result?.drafts) ? result.drafts : []
      contentDraftTotal.value = Number(result?.total ?? contentDrafts.value.length) || 0
      contentDraftPage.value = Number(result?.page) || contentDraftPage.value
      contentDraftPageSize.value = Number(result?.pageSize) || contentDraftPageSize.value
    }
  } catch (e: any) {
    if (brandId.value === forBrandId) contentError.value = e?.data?.statusMessage || e?.message || t('ui.content_optimization_load_failed')
  } finally { if (brandId.value === forBrandId) contentLoading.value = false }
}
function changeContentDraftPage(page: number) {
  if (page < 1 || page > contentDraftPageCount.value || page === contentDraftPage.value || contentLoading.value) return
  contentDraftPage.value = page
  void loadContentDrafts()
}
function changeContentDraftPageSize() { void loadContentDrafts(brandId.value, true) }
function changeContentDraftLocale() { void loadContentDrafts(brandId.value, true) }
async function generateContentDraft() {
  const mode = contentPromptId.value ? 'prompt' : 'general'
  if (!brandId.value || (mode === 'general' && !contentEditorBody.value.trim()) || contentGenerating.value || deletingContentDraftId.value) return
  contentGenerating.value = true; contentError.value = ''; contentSuccess.value = ''
  contentProgressElapsed.value = 0; if (contentProgressTimer) clearInterval(contentProgressTimer); contentProgressTimer = setInterval(() => contentProgressElapsed.value++, 1000)
  const forBrandId = brandId.value
  const generationLanguage = contentLanguage.value
  try {
    const result = await $fetch<any>(`/api/brands/${forBrandId}/content-optimization`, { method: 'POST', body: { mode, ...(contentPromptId.value ? { promptId: contentPromptId.value } : {}), content: contentEditorBody.value, locale: generationLanguage } })
    if (brandId.value !== forBrandId) return
    const generatedDraft = result?.draft || result
    if (generatedDraft && typeof generatedDraft === 'object') {
      const draft = { ...generatedDraft, locale: generatedDraft.locale || generationLanguage }
      if (draft.id) await loadContentDrafts(forBrandId, true)
      contentEditorBody.value = ''
      contentDraftId.value = ''
    }
    contentSuccess.value = t('ui.content_draft_saved')
  } catch (e: any) { contentError.value = contentRequestError(e, t('ui.content_draft_generate_failed')) }
  finally { contentGenerating.value = false; if (contentProgressTimer) clearInterval(contentProgressTimer); contentProgressTimer = undefined }
}
async function saveContentDraft() {
  if (!brandId.value || !contentDraftId.value || contentSaving.value || deletingContentDraftId.value) return
  contentSaving.value = true; contentError.value = ''; contentSuccess.value = ''
  try {
    const result = await $fetch<any>(`/api/brands/${brandId.value}/content-optimization/${encodeURIComponent(contentDraftId.value)}`, { method: 'PATCH', body: { content: contentBody.value } })
    const savedDraft = result?.draft || result
    const previousDraft = contentDrafts.value.find((item) => item.id === contentDraftId.value)
    const draft = { ...previousDraft, ...savedDraft, locale: previousDraft?.locale || savedDraft?.locale }
    if (draft?.id) { contentDrafts.value = [draft, ...contentDrafts.value.filter((item) => item.id !== draft.id)]; selectedContentDraft.value = draft }
    contentSuccess.value = t('ui.content_changes_saved')
  } catch (e: any) { contentError.value = contentRequestError(e, t('ui.content_draft_save_failed')) }
  finally { contentSaving.value = false }
}
async function deleteContentDraft(draft: any) {
  const draftId = String(draft.id || '')
  if (!brandId.value || !draftId || deletingContentDraftId.value || contentSaving.value || contentGenerating.value) return
  const title = draft.title || draft.headline || t('ui.content_untitled')
  if (!confirm(t('messages.deleteContentDraft', { title }))) return
  const forBrandId = brandId.value
  deletingContentDraftId.value = draftId
  contentError.value = ''; contentSuccess.value = ''
  try {
    await $fetch(`/api/brands/${forBrandId}/content-optimization/${encodeURIComponent(draftId)}`, { method: 'DELETE' })
    if (brandId.value !== forBrandId) return
    await loadContentDrafts(forBrandId)
    if (contentDraftId.value === draftId) {
      closeContentDrawer()
      selectedContentDraft.value = null
      contentDraftId.value = ''
      contentBody.value = ''
    }
    contentSuccess.value = t('ui.content_draft_deleted')
  } catch (e: any) {
    if (brandId.value === forBrandId) contentError.value = contentRequestError(e, t('ui.content_draft_delete_failed'))
  } finally { deletingContentDraftId.value = '' }
}
async function copyContentDraft(draft: any) {
  const content = String(draft.content || draft.body || draft.text || '')
  if (!content) return
  try { await navigator.clipboard.writeText(content); copiedDraftId.value = String(draft.id || 'draft'); setTimeout(() => copiedDraftId.value = '', 1800) }
  catch { contentError.value = t('ui.clipboard_access_is_unavailable_download_llms_txt_instead') }
}
function editContentDraft(draft: any) {
  selectedContentDraft.value = draft
  contentDraftId.value = String(draft.id || '')
  contentPromptId.value = String(draft.promptId || '')
  if (contentLanguages.some((item) => item.value === draft.locale)) contentLanguage.value = draft.locale
  contentBody.value = String(draft.content || draft.body || draft.text || '')
  contentSuccess.value = ''
  contentError.value = ''
  contentDrawerOpen.value = true
}
function closeContentDrawer() { contentDrawerOpen.value = false }
function optimizePromptFromResults(promptId: string) {
  contentPromptFilter.value = 'unmentioned'
  contentPromptId.value = promptId
  contentEditorBody.value = ''
  contentSuccess.value = ''
  contentError.value = ''
  tab.value = 'content'
}
function contentDraftPrompt(draft: any) {
  return data.value.prompts.find((item: any) => item.id === draft.promptId)?.text || draft.promptText || draft.prompt || draft.promptId || t('ui.content_general_mode')
}
function competitorWebsiteKey(value: string) {
  try { const url = new URL(value); url.hash = ''; return url.href } catch { return value }
}
function hasCompetitorAnalysis(website: string) {
  return competitorAnalysis.value.competitors.some((item: any) => competitorWebsiteKey(item.url || item.website || '') === competitorWebsiteKey(website))
}
async function addCompetitorWebsite() {
  if (competitorSaving.value || competitorLoading.value || !brandId.value) return
  const value = competitorWebsiteInput.value.trim()
  if (!value) return
  let website: string
  try { const url = new URL(value); if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) throw new Error(); url.hash = ''; website = url.href } catch { competitorError.value = t('ui.enter_valid_competitor_url'); return }
  if (competitorWebsites.value.some((item) => competitorWebsiteKey(item) === website)) { competitorError.value = t('ui.competitor_website_exists'); return }
  if (competitorWebsites.value.length >= 20) return
  const saved = await saveCompetitorWebsites([...competitorWebsites.value, website], [website])
  if (saved) competitorWebsiteInput.value = ''
}
function removeCompetitorWebsite(website: string) {
  if (competitorSaving.value || competitorLoading.value || !confirm(t('messages.removeCompetitorWebsite', { website }))) return
  return saveCompetitorWebsites(competitorWebsites.value.filter((item) => item !== website), [])
}
function reanalyzeCompetitorWebsite(website: string) {
  if (competitorSaving.value || competitorLoading.value || !confirm(t('messages.reanalyzeCompetitorWebsite', { website }))) return
  return saveCompetitorWebsites([...competitorWebsites.value], [website])
}
async function saveCompetitorWebsites(websites: string[], analyzeWebsites: string[]) {
  if (!brandId.value || competitorSaving.value || competitorLoading.value) return false
  const forBrandId = brandId.value
  competitorSaving.value = true; competitorAnalyzingWebsite.value = analyzeWebsites[0] || ''; competitorSaveElapsed.value = 0; competitorSaveTimer = setInterval(() => competitorSaveElapsed.value++, 1000); competitorError.value = ''; competitorSuccess.value = ''
  try {
    const result = await $fetch<any>(`/api/brands/${forBrandId}/competitor-monitor`, { method: 'POST', body: { websites, analyzeWebsites } })
    if (brandId.value !== forBrandId) return false
    competitorWebsites.value = Array.isArray(result.websites) ? result.websites : websites
    competitorAnalysis.value = normalizeCompetitorAnalysis(result)
    competitorSuccess.value = t(analyzeWebsites.length ? 'ui.competitor_monitor_updated' : 'ui.competitor_website_removed')
    return true
  } catch (e: any) {
    if (brandId.value === forBrandId) {
      // The service saves registration before analysis; refresh to expose retry.
      await loadCompetitorMonitor(forBrandId)
      if (brandId.value !== forBrandId) return false
      competitorError.value = e?.data?.statusMessage || e?.message || t('ui.competitor_monitor_save_failed')
    }
    return false
  } finally { competitorSaving.value = false; competitorAnalyzingWebsite.value = ''; if (competitorSaveTimer) clearInterval(competitorSaveTimer); competitorSaveTimer = undefined }
}
onBeforeUnmount(() => { if (competitorSaveTimer) clearInterval(competitorSaveTimer) })
async function loadBrandViews() { if (!brandId.value) return; const selectedId = brandId.value; await loadCompetitorMonitor(selectedId); if (brandId.value === selectedId) { llmsForm.url = selectedBrand.value?.domain || '' } }
async function loadAdmin() { if (data.value.isAdmin) adminData.value = await $fetch<any>('/api/admin') }
async function loadCustomerUsers() {
  if (!data.value.isAdmin) return
  try {
    const result = await $fetch<any>('/api/admin/customer-brands')
    customerUsers.value = result.customers || []
    if (!targetCustomerId.value && customerUsers.value.length) targetCustomerId.value = customerUsers.value[0].id
    syncCustomerTarget()
  } catch (e: any) { error.value = e?.data?.statusMessage || e?.message || t('ui.automation_customer_load_failed') }
}
function syncCustomerTarget() {
  const brands = targetCustomerBrands.value
  if (!brands.some((item: any) => item.id === targetCustomerBrandId.value)) targetCustomerBrandId.value = brands[0]?.id || ''
}
function selectCustomerBrand() { syncCustomerTarget(); if (targetCustomerBrandId.value) brandId.value = targetCustomerBrandId.value }
async function refreshAdmin() { try { await loadAdmin(); await load(false) } catch (e: any) { error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_refresh_admin_data') } }
async function loadPromptLibrary(page = promptLibraryPage.value) {
  if (!brandId.value || promptLibraryLoading.value) return
  const requestedBrand = brandId.value
  promptLibraryLoading.value = true
  try {
    const result = await $fetch<any>(`/api/brands/${encodeURIComponent(requestedBrand)}/prompts`, { query: { page, search: promptSearch.value || undefined, category: promptCategory.value !== 'all' ? promptCategory.value : undefined } })
    if (brandId.value !== requestedBrand) return
    promptLibraryPrompts.value = result.prompts || []
    promptLibraryTotal.value = Number(result.total) || 0
    promptLibraryPageSize.value = Number(result.pageSize) || 10
    promptLibraryPage.value = Number(result.page) || 1
  } catch (e: any) {
    error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard')
  } finally {
    promptLibraryLoading.value = false
  }
}
async function loadTrackedPrompts(page = trackedPromptPage.value) {
  if (!brandId.value || trackedPromptLoading.value) return
  const requestedBrand = brandId.value
  trackedPromptLoading.value = true
  try {
    const result = await $fetch<any>(`/api/brands/${encodeURIComponent(requestedBrand)}/prompts`, { query: { page, active: 'true' } })
    if (brandId.value !== requestedBrand) return
    trackedPrompts.value = result.prompts || []
    trackedPromptTotal.value = Number(result.total) || 0
    trackedPromptPageSize.value = Number(result.pageSize) || 10
    trackedPromptPage.value = Number(result.page) || 1
  } catch (e: any) {
    error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard')
  } finally {
    trackedPromptLoading.value = false
  }
}
async function load(showLoading: boolean | Event = true) { if (showLoading !== false) loading.value = true; error.value = ''; try { const result = await $fetch<any>('/api/dashboard', { query: { brandId: brandId.value || undefined, notificationId: focusNotificationId.value || undefined } }); const activeIds = result.prompts.filter((item: any) => item.isActive).map((item: any) => item.id); if (loadedPromptBrandId.value !== (result.selectedBrandId || '')) selectedRunPromptIds.value = activeIds; else { const previousActiveIds = new Set(data.value.prompts.filter((item: any) => item.isActive).map((item: any) => item.id)); selectedRunPromptIds.value = [...new Set([...selectedRunPromptIds.value.filter((id) => activeIds.includes(id)), ...activeIds.filter((id: string) => !previousActiveIds.has(id))])] }; loadedPromptBrandId.value = result.selectedBrandId || ''; data.value = result; if (!result.isAdmin && tab.value === 'activation-codes') tab.value = 'overview'; brandId.value = result.selectedBrandId || result.brands[0]?.id || ''; await loadBrandViews(); if (import.meta.client && !localStorage.getItem('geohi-onboarding-complete') && !localStorage.getItem('geohi-onboarding-skipped') && !result.brands.length) showOnboarding.value = true } catch (e: any) { if (e?.statusCode === 401) return navigateTo(localePath('/login')); error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard') } finally { if (showLoading !== false) loading.value = false } }
async function loadCollectionProviders() { if (collectionProviders.value.length) return; const result = await $fetch<any>('/api/providers'); collectionProviders.value = Object.keys(result.providers || {}).map((id) => ({ id })); selectedProviders.value = collectionProviders.value.map(({ id }) => id) }
function scheduleEndpoint(id: string) {
  return `/api/brands/${encodeURIComponent(id)}/collection-schedules`
}
async function loadSchedules() {
  if (!brandId.value || scheduleLoading.value || scheduleSaving.value) return
  const view = scheduleView
  scheduleLoading.value = true
  scheduleError.value = ''
  try {
    const result = await $fetch<{ schedules: CollectionSchedule[] }>(scheduleEndpoint(brandId.value))
    if (view === scheduleView) schedules.value = result.schedules
  } catch (error: any) {
    if (view === scheduleView) scheduleError.value = error?.data?.statusMessage || t('ui.automation_load_failed')
  } finally {
    if (view === scheduleView) scheduleLoading.value = false
  }
}
async function ensureBrandSchedule(forBrandId = brandId.value) {
  if (!forBrandId || scheduleLoading.value || scheduleSaving.value) return
  try {
    const result = await $fetch<{ schedules: CollectionSchedule[] }>(scheduleEndpoint(forBrandId))
    if (result.schedules?.length) return
    await $fetch(scheduleEndpoint(forBrandId), {
      method: 'POST',
      body: { name: t('ui.automation_default_name'), frequency: planCadence.value, time: '09:00', weekday: '1', timezone: 'Asia/Shanghai', memberId: '', providerIds: [...selectedProviders.value], promptScope: 'tracked' }
    })
    if (forBrandId === brandId.value && tab.value === 'automation') await loadSchedules()
  } catch (error: any) {
    if (forBrandId === brandId.value) scheduleError.value = error?.data?.statusMessage || t('ui.automation_save_failed')
  }
}
async function mutateSchedule(method: 'POST' | 'PATCH' | 'DELETE', schedule?: CollectionSchedule) {
  if (!selectedBrand.value || loading.value || scheduleLoading.value || scheduleSaving.value) return
  const view = scheduleView
  const endpoint = scheduleEndpoint(brandId.value)
  const url = schedule ? `${endpoint}/${encodeURIComponent(schedule.id)}` : endpoint
  const body = method === 'POST'
    ? { ...scheduleForm, targetUserId: targetCustomerId.value, frequency: planCadence.value, memberId: '', name: scheduleForm.name.trim() || t('ui.automation_default_name') }
    : method === 'PATCH' ? { enabled: !schedule?.enabled } : undefined

  scheduleSaving.value = true
  scheduleError.value = ''
  scheduleSuccess.value = ''
  const replacingSchedule = Boolean(editingScheduleId.value)
  try {
    const updated = await $fetch<CollectionSchedule>(url, { method, body, retry: 0 })
    if (view !== scheduleView) return
    if (method === 'POST') {
      if (editingScheduleId.value) {
        const previousId = editingScheduleId.value
        await $fetch(`${endpoint}/${encodeURIComponent(previousId)}`, { method: 'DELETE', retry: 0 })
        schedules.value = [updated, ...schedules.value.filter((item) => item.id !== previousId)]
        editingScheduleId.value = ''
      } else schedules.value = [updated, ...schedules.value]
      scheduleForm.name = ''
      scheduleSuccess.value = t(replacingSchedule ? 'ui.automation_updated' : 'ui.automation_saved')
    } else if (method === 'PATCH') {
      schedules.value = schedules.value.map((item) => item.id === schedule?.id ? updated : item)
    } else {
      schedules.value = schedules.value.filter((item) => item.id !== schedule?.id)
    }
  } catch (error: any) {
    if (view === scheduleView) scheduleError.value = error?.data?.statusMessage || t('ui.automation_save_failed')
  } finally {
    if (view === scheduleView) scheduleSaving.value = false
  }
}
function editSchedule(schedule: CollectionSchedule) {
  editingScheduleId.value = schedule.id
  scheduleForm.name = schedule.name
  scheduleForm.time = schedule.time
  scheduleForm.weekday = schedule.weekday
  scheduleForm.timezone = schedule.timezone
  scheduleForm.providerIds = [...schedule.providerIds]
  scheduleForm.promptScope = schedule.promptScope
  scheduleError.value = ''
  scheduleSuccess.value = ''
}
function cancelScheduleEdit() {
  editingScheduleId.value = ''
  scheduleForm.name = ''
  scheduleForm.time = '09:00'
  scheduleForm.weekday = '1'
  scheduleForm.timezone = 'Asia/Shanghai'
  scheduleForm.providerIds = [...selectedProviders.value]
  scheduleForm.promptScope = 'tracked'
}
async function runInitialCollection(forBrandId: string, promptIds: string[]) {
  if (!forBrandId || !promptIds.length) return
  if (!selectedProviders.value.length) await loadCollectionProviders()
  if (!selectedProviders.value.length) return
  try {
    await $fetch(`/api/brands/${forBrandId}/collect`, { method: 'POST', body: { promptIds, providers: [...selectedProviders.value], mode: 'full' } })
    collectSuccess.value = t('ui.automation_initial_collection_started')
  } catch (error: any) {
    collectError.value = error?.data?.statusMessage || t('ui.unable_to_start_collection')
  }
}
function formatScheduleDate(value: string, timezone: string) {
  return new Date(value).toLocaleString(locale.value, { timeZone: timezone })
}
watch(brandId, (id) => {
  scheduleView++
  schedules.value = []
  scheduleLoading.value = false
  scheduleSaving.value = false
  scheduleError.value = ''
  scheduleSuccess.value = ''
  scheduleForm.memberId = ''
  if (id && tab.value === 'automation') void loadSchedules()
})
watch(collectionProviders, (providers) => {
  scheduleForm.providerIds = providers.map(({ id }) => id)
})
function stopCollectionPolling() { if (collectionPollTimer) clearTimeout(collectionPollTimer); collectionPollTimer = undefined; collectionJobId.value = '' }
async function pollCollectionStatus(forBrandId: string, jobId: string) {
  if (collectionJobId.value !== jobId || brandId.value !== forBrandId) return
  try {
    const status = await $fetch<any>(`/api/brands/${forBrandId}/collect/${encodeURIComponent(jobId)}`)
    if (collectionJobId.value !== jobId) return
    if (status.status === 'completed') {
      stopCollectionPolling()
      await load(false)
      collectSuccess.value = t('messages.collectionCompleted', { runs: status.result?.runs || 0 })
      return
    }
    if (status.status === 'failed') {
      stopCollectionPolling()
      collectError.value = status.error || t('ui.collection_failed')
      return
    }
  } catch (e: any) {
    if (e?.statusCode === 404) {
      stopCollectionPolling()
      collectError.value = e?.data?.statusMessage || t('ui.collection_status_unavailable')
      return
    }
  }
  if (collectionJobId.value !== jobId || brandId.value !== forBrandId) return
  collectionPollTimer = setTimeout(() => pollCollectionStatus(forBrandId, jobId), 5000)
}
async function triggerCollection() { const promptIds = selectedRunPromptIds.value.filter((id) => data.value.prompts.some((item: any) => item.id === id && item.isActive)); if (!brandId.value || collecting.value || !selectedProviders.value.length || !promptIds.length) return; collecting.value = true; collectError.value = ''; collectSuccess.value = ''; stopCollectionPolling(); try { const forBrandId = brandId.value; const result = await $fetch<any>(`/api/brands/${forBrandId}/collect`, { method: 'POST', body: { promptIds, providers: [...selectedProviders.value], mode: 'full' } }); const jobId = result.jobId || result.id; if (jobId) { collectionJobId.value = String(jobId); collectSuccess.value = t('messages.queued', { id: jobId }); await pollCollectionStatus(forBrandId, String(jobId)) } else { collectSuccess.value = t('ui.collection_queued_results_will_appear_here_when_ready') } } catch (e: any) { collectError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_start_collection') } finally { collecting.value = false } }
watch(brandId, (a, old) => { if (old && a !== old) { competitorWebsites.value = []; competitorAnalysis.value = { competitors: [] }; competitorWebsiteInput.value = ''; promptLibraryPage.value = 1; promptLibraryPrompts.value = []; promptLibraryTotal.value = 0; trackedPromptPage.value = 1; trackedPrompts.value = []; trackedPromptTotal.value = 0; contentDrafts.value = []; contentDraftTotal.value = 0; contentDraftPage.value = 1; contentDraftLocale.value = ''; contentPromptId.value = ''; contentEditorBody.value = ''; contentBody.value = ''; contentDraftId.value = ''; selectedContentDraft.value = null; contentDrawerOpen.value = false; competitorError.value = ''; competitorSuccess.value = ''; stopCollectionPolling(); collectError.value = ''; collectSuccess.value = ''; if (focusNotificationId.value) { focusNotificationId.value = ''; const query = { ...route.query }; delete query.notificationId; navigateTo({ path: route.path, query }, { replace: true }) }; load().then(() => { if (tab.value === 'prompts') { void loadPromptLibrary(1); void loadTrackedPrompts(1) } }) } }); onMounted(async () => { await load(); if (tab.value === 'prompts') { await loadPromptLibrary(1); await loadTrackedPrompts(1) }; if (data.value.isAdmin) await loadCollectionProviders().catch((e: any) => { collectError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_start_collection') }) }); watch(() => data.value.isAdmin, (isAdmin) => { if (isAdmin) void loadCustomerUsers() }, { immediate: true }); watch(targetCustomerId, syncCustomerTarget); onBeforeUnmount(() => { stopCollectionPolling(); if (contentProgressTimer) clearInterval(contentProgressTimer) })
watch(tab, (value) => {
  if (value === 'prompts') { void loadPromptLibrary(); void loadTrackedPrompts() }
  if (value === 'content') loadContentDrafts()
  if (value === 'automation') void loadSchedules()
})
watch([promptSearch, promptCategory], () => { promptLibraryPage.value = 1; if (tab.value === 'prompts') void loadPromptLibrary(1) })
async function createPrompt() { if (!promptForm.text.trim() || !brandId.value) return; saving.value = true; try { await $fetch('/api/prompts', { method: 'POST', body: { ...promptForm, brandId: brandId.value } }); Object.assign(promptForm, { text: '', category: 'general', intent: '' }); showPrompt.value = false; await load(false); await loadPromptLibrary(1) } finally { saving.value = false } }
async function generateSupplementPrompts() {
  if (!brandId.value || supplementLoading.value || supplementSaving.value) return
  supplementModalOpen.value = true
  supplementLoading.value = true
  supplementError.value = ''
  supplementSuggestions.value = []
  try {
    const result = await $fetch<any>(`/api/brands/${brandId.value}/prompt-suggestions/supplement`, { method: 'POST' })
    const existingTexts = new Set(data.value.prompts.map((item: any) => item.text.trim().toLocaleLowerCase()))
    const seen = new Set<string>()
    const suggestions = Array.isArray(result) ? result : Array.isArray(result?.suggestions) ? result.suggestions : Array.isArray(result?.prompts) ? result.prompts : []
    supplementSuggestions.value = suggestions.map((item: any) => ({
      text: String(typeof item === 'string' ? item : item?.text || '').trim(),
      category: String(item?.category || 'general'),
      intent: item?.intent ? String(item.intent).trim() : '',
      selected: true
    })).filter((item: any) => {
      const key = item.text.toLocaleLowerCase()
      if (!key || existingTexts.has(key) || seen.has(key)) return false
      seen.add(key)
      return true
    })
    if (!supplementSuggestions.value.length) supplementError.value = t('ui.no_new_supplement_prompts')
  } catch (e: any) {
    supplementError.value = e?.statusCode === 502 && e?.data?.statusMessage?.includes('does not support supplemental')
      ? t('ui.supplement_prompts_service_unavailable')
      : e?.data?.statusMessage || e?.message || t('ui.unable_to_generate_supplement_prompts')
  } finally {
    supplementLoading.value = false
  }
}
async function addSupplementPrompts() {
  const prompts = supplementSuggestions.value.filter((item: any) => item.selected).map(({ text, category, intent }: any) => ({ text, category, intent }))
  if (!prompts.length || !brandId.value || supplementSaving.value) return
  supplementSaving.value = true
  supplementError.value = ''
  try {
    await $fetch('/api/prompts/bulk', { method: 'POST', body: { brandId: brandId.value, prompts } })
    supplementModalOpen.value = false
    supplementSuggestions.value = []
    await load(false)
    await loadPromptLibrary(1)
  } catch (e: any) {
    supplementError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_save_prompts')
  } finally {
    supplementSaving.value = false
  }
}
async function setPromptTracking(item: any, event: Event) { const isActive = (event.target as HTMLInputElement).checked; if (savingPromptId.value) return; const hadTrackedPrompts = trackedPromptCount.value > 0; savingPromptId.value = item.id; error.value = ''; try { const updated = await $fetch<any>(`/api/prompts/${item.id}`, { method: 'PATCH', body: { isActive } }); Object.assign(item, updated); const dashboardPrompt = data.value.prompts.find((prompt: any) => prompt.id === item.id); if (dashboardPrompt) Object.assign(dashboardPrompt, updated); selectedRunPromptIds.value = isActive ? [...new Set([...selectedRunPromptIds.value, item.id])] : selectedRunPromptIds.value.filter((id) => id !== item.id); data.value.metrics.prompts = trackedPromptCount.value; await loadTrackedPrompts(isActive ? 1 : Math.min(trackedPromptPage.value, Math.max(1, Math.ceil((trackedPromptTotal.value - 1) / trackedPromptPageSize.value)))); if (isActive && !hadTrackedPrompts) { await runInitialCollection(brandId.value, [item.id]); if (data.value.isAdmin) await ensureBrandSchedule() } } catch (e: any) { (event.target as HTMLInputElement).checked = item.isActive; error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard') } finally { savingPromptId.value = '' } }
function setPromptForRun(item: any, event: Event) { const checked = (event.target as HTMLInputElement).checked; selectedRunPromptIds.value = checked ? [...new Set([...selectedRunPromptIds.value, item.id])] : selectedRunPromptIds.value.filter((id) => id !== item.id) }
async function removeTrackedPrompt(item: any) { if (savingPromptId.value || !confirm(t('messages.removePrompt', { prompt: item.text }))) return; savingPromptId.value = item.id; error.value = ''; try { const updated = await $fetch<any>(`/api/prompts/${item.id}`, { method: 'PATCH', body: { isActive: false } }); Object.assign(item, updated); const dashboardPrompt = data.value.prompts.find((prompt: any) => prompt.id === item.id); if (dashboardPrompt) Object.assign(dashboardPrompt, updated); selectedRunPromptIds.value = selectedRunPromptIds.value.filter((id) => id !== item.id); data.value.metrics.prompts = trackedPromptCount.value; await loadTrackedPrompts(Math.min(trackedPromptPage.value, Math.max(1, Math.ceil((trackedPromptTotal.value - 1) / trackedPromptPageSize.value)))) } catch (e: any) { error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard') } finally { savingPromptId.value = '' } }
async function deletePromptFromLibrary(item: any) { if (savingPromptId.value || !confirm(t('messages.deletePrompt', { prompt: item.text }))) return; savingPromptId.value = item.id; error.value = ''; try { await $fetch(`/api/prompts/${item.id}`, { method: 'DELETE' }); data.value.prompts = data.value.prompts.filter((prompt: any) => prompt.id !== item.id); promptLibraryTotal.value = Math.max(0, promptLibraryTotal.value - 1); selectedRunPromptIds.value = selectedRunPromptIds.value.filter((id) => id !== item.id); data.value.metrics.prompts = trackedPromptCount.value; await loadPromptLibrary(Math.min(promptLibraryPage.value, Math.max(1, Math.ceil(promptLibraryTotal.value / promptLibraryPageSize.value)))) } catch (e: any) { error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_load_dashboard') } finally { savingPromptId.value = '' } }
async function analyzeOnboardingBrand() {
  onboardingAnalyzing.value = true
  onboardingError.value = ''
  try {
    if (!onboardingBrandId.value) {
      const created = await $fetch<any>('/api/brands', { method: 'POST', body: { name: onboardingForm.brandName, domain: onboardingForm.domain } })
      onboardingBrandId.value = created.id
      brandId.value = created.id
    }
    onboardingSuggestions.value = (await loadSuggestions(onboardingBrandId.value)).map((item: any) => ({ ...item, selected: true }))
    if (onboardingSuggestions.value.length) await $fetch('/api/prompts/bulk', { method: 'POST', body: { brandId: onboardingBrandId.value, prompts: onboardingSuggestions.value } })
  } catch (e: any) {
    onboardingError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_continue')
  } finally { onboardingAnalyzing.value = false }
}
async function advanceOnboarding() {
  if (onboardingSaving.value || onboardingAnalyzing.value) return
  onboardingError.value = ''
  onboardingSaving.value = true
  try {
    if (onboardingStep.value === 2) {

      if (!onboardingForm.brandName.trim() || !onboardingForm.domain.trim()) return
      onboardingStep.value = 3
      await analyzeOnboardingBrand()
    } else if (!onboardingSuggestions.value.length) {
      await analyzeOnboardingBrand()
    } else {
      if (onboardingSuggestions.value.length) await $fetch('/api/prompts/bulk', { method: 'POST', body: { brandId: brandId.value, prompts: onboardingSuggestions.value } })
      const chosenPrompts = onboardingSuggestions.value.filter((item) => item.selected).map((item) => ({ ...item, isActive: true }))
      if (chosenPrompts.length) {
        const saved = await $fetch<any>('/api/prompts/bulk', { method: 'POST', body: { brandId: brandId.value, prompts: chosenPrompts } })
        const promptIds = [...(saved.created || []), ...(saved.updated || [])].filter((item: any) => chosenPrompts.some((chosen) => chosen.text === item.text)).map((item: any) => item.id)
        await runInitialCollection(brandId.value, promptIds)
        if (data.value.isAdmin) await ensureBrandSchedule(brandId.value)
      }
      finishOnboarding()
      await load()
    }
  } catch (e: any) { onboardingError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_continue') }
  finally { onboardingSaving.value = false }
}
function finishOnboarding() { showOnboarding.value = false; if (import.meta.client) { localStorage.setItem('geohi-onboarding-complete', '1'); localStorage.removeItem('geohi-onboarding-skipped') } }
function openOnboarding() { onboardingBrandId.value = ''; onboardingError.value = ''; onboardingStep.value = 2; onboardingSuggestions.value = []; showOnboarding.value = true }
function skipOnboarding() { showOnboarding.value = false; if (import.meta.client) localStorage.setItem('geohi-onboarding-skipped', '1') }
async function signOut() { accountOpen.value = false; await auth.signOut(); await navigateTo(localePath('/login')) }
async function generateLlms() { if (!brandId.value || !llmsForm.url.trim() || llmsLoading.value) return; const generatingBrand = brandId.value; llmsLoading.value = true; llmsError.value = ''; copied.value = false; try { const result = await $fetch<any>(`/api/brands/${generatingBrand}/llms-txt`, { method: 'POST', body: { ...llmsForm } }); if (brandId.value === generatingBrand) llmsContent.value = result.content } catch (e: any) { if (brandId.value === generatingBrand) llmsError.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_generate_llms_txt') } finally { llmsLoading.value = false } }
async function copyLlms() { if (!llmsContent.value) return; try { await navigator.clipboard.writeText(llmsContent.value); copied.value = true; setTimeout(() => copied.value = false, 1800) } catch { llmsError.value = t('ui.clipboard_access_is_unavailable_download_llms_txt_instead') } }
function downloadLlms() { if (!llmsContent.value) return; const blob = new Blob([llmsContent.value], { type: 'text/plain;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'llms.txt'; link.click(); URL.revokeObjectURL(link.href) }
async function runGeoCheck() {
  if (!geoCheckUrl.value.trim() || geoCheckLoading.value) return
  geoCheckLoading.value = true; geoCheckError.value = ''; geoCheckReport.value = null
  try { geoCheckReport.value = await $fetch<any>('/api/geo-check', { method: 'POST', body: { url: geoCheckUrl.value } }) }
  catch (e: any) { geoCheckError.value = e?.data?.statusMessage || e?.message || t('ui.geo_check_failed') }
  finally { geoCheckLoading.value = false }
}
async function saveAdminBrand(item: any) { await $fetch(`/api/brands/${item.id}`, { method: 'PATCH', body: item }); await loadAdmin() }
async function deleteAdminBrand(item: any) { if (confirm(t('messages.deleteBrand', { name: item.name }))) { await $fetch(`/api/brands/${item.id}`, { method: 'DELETE' }); await loadAdmin() } }
</script>
<template>
  <div class="min-h-screen bg-[#f8f7f4] text-[#17201f]"><div class="flex min-h-screen">
    <aside class="hidden w-64 shrink-0 border-r border-[#e5e6e1] bg-white px-5 py-6 lg:flex lg:flex-col"><NuxtLinkLocale to="/" class="mb-7 flex items-center gap-2 px-2 text-xl font-bold"><img :src="geohiIcon" alt="" class="h-8 w-8 rounded-lg object-contain" />GeoHi</NuxtLinkLocale><label v-if="data.brands.length && tab !== 'users'" class="mb-7 block"><span class="mb-2 block px-1 text-[10px] font-semibold uppercase tracking-[.16em] text-[#568167]">{{ $t('ui.brand') }}</span><select v-model="brandId" :aria-label="$t('ui.select_brand')" class="w-full rounded-lg border border-[#d8e3d1] bg-white px-3 py-2 text-sm"><option v-for="item in data.brands" :key="item.id" :value="item.id">{{ item.name }}</option></select><span v-if="selectedBrand?.domain" class="mt-2 block truncate px-1 text-[11px] text-[#8b9290]">{{ selectedBrand.domain }}</span></label><p class="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#9ba39f]">{{ $t('ui.measure') }}</p><nav class="space-y-1"><button v-for="item in nav" :key="item.value" @click="tab = item.value as Tab; item.value === 'admin' && loadAdmin(); item.value === 'content' && loadContentDrafts()" :class="['flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium', tab === item.value ? 'bg-[#edf4e8] text-[#1f5c4d]' : 'text-[#68716f] hover:bg-[#f5f7f2]']"><component :is="item.icon" class="h-4 w-4" />{{ item.label }}</button></nav><div class="mt-auto border-t border-[#edf0ea] pt-4"><p class="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#9ba39f]">{{ $t('contact.communityTitle') }}</p><div class="space-y-1"><a v-for="social in socialLinks" :key="social.key" :href="social.url" target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[#68716f] hover:bg-[#f5f7f2] hover:text-[#1f5c4d]"><component :is="social.icon" class="h-4 w-4" aria-hidden="true" />{{ $t(`contact.${social.key}`) }}<ExternalLink class="ml-auto h-3.5 w-3.5 text-[#9ba39f]" aria-hidden="true" /></a></div><p class="mt-3 px-2 text-xs leading-relaxed text-[#68716f]">{{ $t('ui.track_the_questions_changes_and_sources_that_shape_ai_answers') }}</p></div></aside>
    <div class="min-w-0 flex-1"><header class="flex h-16 items-center justify-between border-b border-[#e5e6e1] bg-white px-5 sm:px-8"><div class="flex min-w-0 items-center gap-3"><NuxtLinkLocale to="/" class="flex items-center gap-2 font-bold lg:hidden"><img :src="geohiIcon" alt="" class="h-7 w-7 rounded-md object-contain" />GeoHi</NuxtLinkLocale><div class="hidden min-w-0 items-center gap-2 lg:flex"><span class="max-w-[180px] truncate text-xs font-semibold text-[#17201f]">{{ selectedBrand?.name || t('messages.chooseBrand') }}</span></div></div><div class="flex items-center gap-3"><button v-if="needsSetup" @click="openOnboarding" class="border border-[#9ab36e] px-3 py-1.5 text-xs font-semibold text-[#1f5c4d]">{{ $t('ui.complete_setup') }}</button><LanguageSwitcher /><NotificationBell /><div v-if="data.user" class="relative border-l border-[#e5e6e1] pl-3"><button type="button" class="flex max-w-[220px] items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#f5f7f2]" :aria-expanded="accountOpen" :aria-label="$t('ui.account_menu')" @click="accountOpen = !accountOpen"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#edf4e8] text-xs font-bold text-[#1f5c4d]">{{ accountInitials }}</span><span class="hidden min-w-0 sm:block"><span class="block max-w-[130px] truncate text-xs font-semibold text-[#17201f]">{{ data.user.name || data.user.email }}</span><span class="block max-w-[130px] truncate text-[10px] text-[#8b9290]">{{ data.user.email }}</span></span><ChevronDown class="h-4 w-4 shrink-0 text-[#68716f]" /></button><div v-if="accountOpen" class="absolute right-0 top-12 z-30 w-72 border border-[#dfe4dc] bg-white p-4 shadow-xl shadow-[#1f5c4d]/10"><div class="flex items-center gap-3 border-b border-[#edf0ea] pb-4"><span class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1f5c4d] text-sm font-bold text-white">{{ accountInitials }}</span><div class="min-w-0"><p class="truncate text-sm font-semibold">{{ data.user.name || $t('ui.account_default_name') }}</p><p class="truncate text-xs text-[#68716f]">{{ data.user.email }}</p></div></div><dl class="grid grid-cols-2 gap-3 border-b border-[#edf0ea] py-4 text-xs"><div><dt class="text-[#8b9290]">{{ $t('ui.plan') }}</dt><dd class="mt-1 font-semibold capitalize text-[#1f5c4d]">{{ data.user.plan || 'free' }}</dd></div><div><dt class="text-[#8b9290]">{{ $t('ui.account_created') }}</dt><dd class="mt-1 font-medium text-[#17201f]">{{ accountCreatedAt || '—' }}</dd></div></dl><div class="space-y-1 pt-2"><NuxtLinkLocale to="/" class="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-[#68716f] hover:bg-[#f5f7f2]" @click="accountOpen = false"><Home class="h-4 w-4" />{{ $t('ui.back_to_home') }}</NuxtLinkLocale><button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-[#68716f] hover:bg-[#f5f7f2]" @click="accountOpen = false; load(false)"><RefreshCw class="h-4 w-4" />{{ $t('ui.refresh_dashboard') }}</button><button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-[#b45344] hover:bg-[#fff8f6]" @click="signOut"><LogOut class="h-4 w-4" />{{ $t('ui.sign_out') }}</button></div></div></div></div></header>
      <main class="mx-auto max-w-7xl px-5 py-8 sm:px-8"><div class="mb-6 border-b border-[#dfe4dc] pb-3 lg:hidden"><label v-if="data.brands.length && tab !== 'users'" class="block"><span class="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-[.16em] text-[#568167]">{{ $t('ui.brand') }}</span><select v-model="brandId" :aria-label="$t('ui.select_brand')" class="w-full border border-[#d8e3d1] bg-white px-3 py-2.5 text-sm"><option v-for="item in data.brands" :key="item.id" :value="item.id">{{ item.name }}</option></select></label><div class="mt-3 flex gap-2 overflow-x-auto border-t border-[#e1eadc] pt-3"><button v-for="item in nav" :key="item.value" @click="tab = item.value as Tab" :class="['shrink-0 border px-3 py-2 text-xs font-semibold', tab === item.value ? 'border-[#1f5c4d] bg-[#1f5c4d] text-white' : 'border-[#d8e3d1] bg-white text-[#568167]']"><component :is="item.icon" class="mr-1 inline h-3.5 w-3.5" />{{ item.label }}</button></div></div><div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 class="mt-1 text-3xl font-semibold">{{ nav.find((item) => item.value === tab)?.label }}<span class="text-[#9ab36e]">.</span></h1></div><div v-if="tab === 'prompts'" class="flex flex-wrap gap-2"><button @click="generateSupplementPrompts" :disabled="supplementLoading || supplementSaving || !brandId" class="inline-flex items-center rounded-lg border border-[#9ab36e] bg-[#f5faef] px-4 py-2.5 text-sm font-semibold text-[#1f5c4d] disabled:opacity-50"><Sparkles class="mr-1.5 h-4 w-4" />{{ supplementLoading ? $t('ui.generating_supplement_prompts') : $t('ui.ai_supplement_prompts') }}</button><button @click="showPrompt = true" class="rounded-lg bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white"><Plus class="mr-1.5 inline h-4 w-4" />{{ $t('ui.add_prompt') }}</button></div></div>
        <div v-if="loading" class="mt-10 border border-[#e5e6e1] bg-white p-12 text-center text-sm text-[#68716f]">{{ $t('ui.loading_brand_data') }}</div><div v-else-if="error" class="mt-10 border border-[#efd3cd] bg-[#fff8f6] p-6 text-sm text-[#b45344]">{{ error }} <button @click="load" class="ml-2 font-semibold underline">{{ $t('ui.retry') }}</button></div>
        <div v-if="tab === 'overview' && selectedBrand && data.isAdmin" class="mt-4 space-y-3">
          <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <legend class="mb-2 w-full text-sm font-semibold">{{ $t('ui.select_collection_channels') }}</legend>
            <label v-for="provider in collectionProviders" :key="provider.id" class="inline-flex cursor-pointer items-center gap-2 text-sm text-[#68716f]">
              <input v-model="selectedProviders" type="checkbox" :value="provider.id" class="accent-[#1f5c4d]" />
              <span>{{ collectionProviderLabels[provider.id] || provider.id }}</span>
            </label>
          </fieldset>
          <div class="flex flex-wrap items-center gap-3"><button :disabled="collecting || !selectedProviders.length || !collectionProviders.length || !selectedRunPromptCount" @click="triggerCollection" class="bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{{ collecting ? t('messages.starting') : t('messages.run') }}</button><span class="text-xs text-[#68716f]">{{ $t('ui.prompts_selected_for_run', { count: selectedRunPromptCount }) }}</span><span v-if="collectSuccess" class="text-sm text-[#356b42]">{{ collectSuccess }}</span><span v-if="collectError" class="text-sm text-[#b45344]">{{ collectError }}</span></div>
        </div>
        <section v-if="tab === 'automation' && selectedBrand && !loading && !error" class="mt-8 space-y-6">
          <div v-if="data.isAdmin" class="grid gap-3 border border-[#b7d38d] bg-[#f7faf4] p-4 sm:grid-cols-3">
            <label class="block"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#568167]">{{ $t('ui.automation_customer_user') }}</span><select v-model="targetCustomerId" @change="selectCustomerBrand" class="w-full border border-[#d8e3d1] bg-white px-3 py-2.5 text-sm"><option v-for="customer in customerUsers" :key="customer.id" :value="customer.id">{{ customer.name }} · {{ customer.email }}</option></select></label>
            <label class="block"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#568167]">{{ $t('ui.brand') }}</span><select v-model="targetCustomerBrandId" @change="selectCustomerBrand" class="w-full border border-[#d8e3d1] bg-white px-3 py-2.5 text-sm"><option v-for="item in targetCustomerBrands" :key="item.id" :value="item.id">{{ item.name }} · {{ item.domain }}</option></select></label>
            <label class="block"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#568167]">{{ $t('ui.automation_customer_brand') }}</span><select v-model="targetCustomerBrandId" @change="selectCustomerBrand" class="w-full border border-[#d8e3d1] bg-white px-3 py-2.5 text-sm"><option v-for="item in targetCustomerBrands" :key="item.id" :value="item.id">{{ item.name }} · {{ item.domain }}</option></select></label>
          </div>
          <p class="border-b border-[#dfe4dc] pb-5 text-sm text-[#68716f]">{{ $t('ui.automation_description') }}</p>
          <div v-if="data.isAdmin" class="border border-[#dfe8d8] bg-[#f7faf4] px-4 py-3 text-sm text-[#356b42]"><strong>{{ $t('ui.automation_admin_context') }}</strong> {{ selectedBrand.name }}</div>
          <div class="grid gap-6 xl:grid-cols-[.8fr_1.2fr]">
            <form v-if="data.isAdmin" class="border border-[#e5e6e1] bg-white p-5 sm:p-6" @submit.prevent="mutateSchedule('POST')">
              <div class="flex items-start gap-3">
                <div class="grid h-10 w-10 shrink-0 place-items-center bg-[#edf4e8] text-[#1f5c4d]">
                  <CalendarClock class="h-5 w-5" />
                </div>
                <div>
                  <h2 class="text-lg font-semibold">{{ $t(editingScheduleId ? 'ui.automation_edit_title' : 'ui.automation_new_title') }}</h2>
                  <p class="mt-1 text-sm leading-relaxed text-[#68716f]">{{ $t('ui.automation_new_description') }}</p>
                </div>
              </div>
              <fieldset class="mt-6 space-y-4" :disabled="scheduleSaving">
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_name') }}</span>
                  <input v-model="scheduleForm.name" maxlength="120" :placeholder="$t('ui.automation_name_placeholder')" class="w-full border border-[#dfe4dc] px-3 py-2.5 text-sm" />
                </label>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div>
                    <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_frequency') }}</span>
                    <div class="border border-[#dfe4dc] bg-[#f7faf4] px-3 py-2.5 text-sm font-semibold text-[#1f5c4d]">{{ $t(`ui.automation_frequency_${planCadence}`) }} · {{ $t('ui.automation_plan_controlled') }}</div>
                  </div>
                  <label>
                    <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_run_time') }}</span>
                    <input v-model="scheduleForm.time" type="time" required class="w-full border border-[#dfe4dc] px-3 py-2.5 text-sm" />
                  </label>
                </div>
                <label v-if="scheduleForm.frequency === 'weekly'" class="block">
                  <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_weekday') }}</span>
                  <select v-model="scheduleForm.weekday" class="w-full border border-[#dfe4dc] bg-white px-3 py-2.5 text-sm">
                    <option v-for="(day, index) in scheduleWeekdays" :key="day" :value="String(index)">{{ $t(`ui.automation_${day}`) }}</option>
                  </select>
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_timezone') }}</span>
                  <input v-model.trim="scheduleForm.timezone" required maxlength="100" class="w-full border border-[#dfe4dc] px-3 py-2.5 text-sm" />
                </label>
                <div>
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.select_collection_channels') }}</span>
                  <div class="flex flex-wrap gap-x-4 gap-y-2">
                    <label v-for="provider in collectionProviders" :key="provider.id" class="inline-flex items-center gap-2 text-sm text-[#68716f]">
                      <input v-model="scheduleForm.providerIds" type="checkbox" :value="provider.id" class="accent-[#1f5c4d]" />
                      <span>{{ collectionProviderLabels[provider.id] || provider.id }}</span>
                    </label>
                  </div>
                </div>
                <label class="block">
                  <span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.automation_prompt_scope') }}</span>
                  <select v-model="scheduleForm.promptScope" class="w-full border border-[#dfe4dc] bg-white px-3 py-2.5 text-sm">
                    <option value="tracked">{{ $t('ui.automation_tracked_prompts') }}</option>
                    <option value="all">{{ $t('ui.automation_all_prompts') }}</option>
                  </select>
                </label>
              </fieldset>
              <p v-if="scheduleError" role="alert" class="mt-4 text-sm text-[#b45344]">{{ scheduleError }}</p>
              <p v-if="scheduleSuccess" role="status" class="mt-4 text-sm text-[#356b42]">{{ scheduleSuccess }}</p>
              <div class="mt-5 flex gap-2"><button type="submit" :disabled="scheduleSaving || scheduleLoading || !scheduleForm.providerIds.length" class="inline-flex flex-1 items-center justify-center gap-2 bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">
                <CalendarClock class="h-4 w-4" />{{ $t('ui.automation_save') }}</button><button v-if="editingScheduleId" type="button" :disabled="scheduleSaving" @click="cancelScheduleEdit" class="border border-[#dfe4dc] px-4 py-3 text-sm font-semibold text-[#68716f]">{{ $t('ui.cancel') }}</button></div>
            </form>
            <div v-else class="border border-[#e5e6e1] bg-white p-5 sm:p-6"><CalendarClock class="h-6 w-6 text-[#568167]" /><h2 class="mt-3 text-lg font-semibold">{{ $t('ui.automation_customer_title') }}</h2><p class="mt-2 text-sm leading-relaxed text-[#68716f]">{{ $t('ui.automation_customer_description') }}</p></div>
            <div class="border border-[#e5e6e1] bg-white">
              <div class="flex items-center gap-2 border-b border-[#edf0ea] px-5 py-4">
                <div>
                  <h2 class="text-lg font-semibold">{{ $t('ui.automation_tasks') }}</h2>
                  <p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.automation_tasks_description') }}</p>
                </div>
                <button type="button" :disabled="scheduleLoading || scheduleSaving" :aria-label="$t('ui.automation_refresh')" :title="$t('ui.automation_refresh')" @click="loadSchedules" class="ml-auto grid h-8 w-8 shrink-0 place-items-center border border-[#dfe4dc] text-[#568167] disabled:opacity-40">
                  <RefreshCw class="h-4 w-4" />
                </button>
              </div>
              <p v-if="scheduleLoading" role="status" class="p-5 text-sm text-[#68716f]">{{ $t('ui.automation_loading') }}</p>
              <div v-else-if="schedules.length" class="divide-y divide-[#edf0ea]">
                <article v-for="schedule in schedules" :key="schedule.id" class="p-5">
                  <div class="flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <h3 class="truncate font-semibold">{{ schedule.name }}</h3>
                        <span :class="['shrink-0 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', schedule.enabled ? 'bg-[#edf4e8] text-[#356b42]' : 'bg-[#f1f2ef] text-[#8b9290]']">{{ schedule.enabled ? $t('ui.automation_enabled') : $t('ui.automation_paused') }}</span>
                      </div>
                      <p class="mt-1 text-sm text-[#68716f]">{{ $t(`ui.automation_frequency_${schedule.frequency}`) }}<template v-if="schedule.frequency === 'weekly'"> · {{ $t(`ui.automation_${scheduleWeekdays[Number(schedule.weekday)]}`) }}</template> · {{ schedule.time }} · {{ schedule.timezone }}</p>
                    </div>
                    <div class="flex shrink-0 gap-1">
                      <button type="button" :disabled="scheduleSaving" @click="editSchedule(schedule)" :title="$t('ui.automation_edit')" class="grid h-8 w-8 place-items-center border border-[#dfe4dc] text-[#568167]"><Pencil class="h-4 w-4" /></button>
                      <button type="button" :disabled="scheduleSaving" @click="mutateSchedule('PATCH', schedule)" :title="$t(schedule.enabled ? 'ui.automation_pause' : 'ui.automation_resume')" class="grid h-8 w-8 place-items-center border border-[#dfe4dc] text-[#568167]">
                        <span class="text-xs font-bold">{{ schedule.enabled ? 'Ⅱ' : '▶' }}</span>
                      </button>
                      <button type="button" :disabled="scheduleSaving" @click="mutateSchedule('DELETE', schedule)" :title="$t('ui.delete')" class="grid h-8 w-8 place-items-center text-[#8b9290] hover:bg-[#fff0ed] hover:text-[#b45344]">
                        <Trash2 class="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div class="mt-4 grid gap-3 text-xs text-[#68716f] sm:grid-cols-3">
                    <div class="border-l-2 border-[#9ac276] pl-3">
                      <span class="block text-[#9ba39f]">{{ $t('ui.automation_next_run') }}</span>
                      <strong class="mt-1 block font-medium text-[#17201f]">{{ schedule.enabled ? (schedule.nextRun ? formatScheduleDate(schedule.nextRun, schedule.timezone) : '—') : $t('ui.automation_paused') }}</strong>
                    </div>
                    <div class="border-l-2 border-[#dfe4dc] pl-3">
                      <span class="block text-[#9ba39f]">{{ $t('ui.automation_last_run') }}</span>
                      <strong class="mt-1 block font-medium text-[#17201f]">{{ schedule.lastRun ? formatScheduleDate(schedule.lastRun, schedule.timezone) : $t('ui.automation_not_run') }}</strong>
                      <span v-if="schedule.lastRun" class="mt-1 block">{{ $t(`ui.automation_status_${schedule.lastStatus}`) }}</span>
                    </div>
                  </div>
                </article>
              </div>
              <div v-else-if="!scheduleError" class="grid min-h-[300px] place-items-center p-8 text-center">
                <div>
                  <CalendarClock class="mx-auto h-8 w-8 text-[#9ab36e]" />
                  <h3 class="mt-3 font-semibold">{{ $t('ui.automation_empty_title') }}</h3>
                  <p class="mt-1 max-w-sm text-sm leading-relaxed text-[#68716f]">{{ $t('ui.automation_empty_description') }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        <AdminUsers v-if="tab === 'users' && data.isAdmin" />
        <template v-else-if="selectedBrand || tab === 'admin' || tab === 'geo-check' || tab === 'activation-codes'">
          <AdminRegistrationSettings v-if="tab === 'admin' && data.isAdmin" />
          <AdminCreateForms v-if="tab === 'admin' && data.isAdmin" @created="refreshAdmin" />
          <section v-if="tab === 'admin' && data.isAdmin" class="mt-8 border border-[#e5e6e1] bg-white p-5"><h2 class="text-lg font-semibold">{{ $t('ui.user_channels') }}</h2><p class="mt-1 text-sm text-[#68716f]">{{ $t('ui.user_channels_description') }}</p><div class="mt-4 flex flex-wrap gap-x-5 gap-y-3"><label v-for="channel in adminData.channels" :key="channel.id" class="inline-flex items-center gap-2 text-sm"><input type="checkbox" :checked="channel.enabled" disabled class="accent-[#1f5c4d]" /><span>{{ channel.name }}</span></label></div></section>
          <AdminActivationCodes v-if="tab === 'activation-codes' && data.isAdmin" />
          <section v-if="tab === 'overview'" class="mt-8">
            <div class="relative overflow-hidden rounded-2xl border border-[#b7d38d] bg-[#1f5c4d] p-6 text-white shadow-[0_14px_35px_rgba(31,92,77,.16)] sm:p-7">
              <div class="absolute -right-14 -top-20 h-48 w-48 rounded-full bg-[#c7f36b]/15"></div><div class="absolute -bottom-24 right-24 h-40 w-40 rounded-full border border-[#c7f36b]/20"></div>
              <div class="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div class="min-w-0"><div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[#c7f36b]"><Globe2 class="h-4 w-4" />{{ $t('ui.optimizing_this_site') }}</div><h2 class="mt-3 truncate text-2xl font-semibold sm:text-3xl">{{ selectedBrand?.name || t('messages.yourBrand') }}</h2><a v-if="selectedBrand?.domain" :href="selectedBrand.domain" target="_blank" rel="noreferrer" class="group mt-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:border-[#c7f36b]/60 hover:bg-white/15"><span class="truncate">{{ selectedBrand.domain }}</span><ExternalLink class="h-3.5 w-3.5 shrink-0 text-[#c7f36b] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></a><p v-else class="mt-3 text-sm text-white/70">{{ $t('ui.add_a_site_url_to_start_tracking_its_ai_visibility') }}</p></div><div class="relative flex shrink-0 items-center gap-3 rounded-xl border border-[#c7f36b]/35 bg-[#c7f36b]/10 px-4 py-3"><div class="grid h-10 w-10 place-items-center rounded-full bg-[#c7f36b] text-[#1f5c4d]"><Globe2 class="h-5 w-5" /></div><div><p class="text-[10px] font-semibold uppercase tracking-[.14em] text-[#c7f36b]">{{ $t('ui.geo_focus') }}</p><p class="mt-1 text-sm font-medium text-white/90">{{ $t('ui.ai_discovery') }}</p></div></div></div>
            </div>
            <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><div v-for="card in [{l:t('ui.visibility_score'),v:data.metrics.score,unit:'/100',icon:Activity},{l:t('home.metrics.0'),v:data.metrics.mentions,unit:'',icon:BarChart3},{l:t('home.metrics.1'),v:data.metrics.citations,unit:'',icon:FileText},{l:t('home.metrics.2'),v:data.metrics.prompts,unit:'',icon:Target}]" :key="card.l" class="border border-[#e5e6e1] bg-white p-5"><div class="flex items-center justify-between text-xs font-medium text-[#68716f]">{{ card.l }}<component :is="card.icon" class="h-4 w-4 text-[#9ab36e]" /></div><div class="mt-4 text-3xl font-semibold">{{ card.v }}<span class="ml-1 text-sm font-normal text-[#9ba39f]">{{ card.unit }}</span></div></div></div>
            <div class="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <section class="border border-[#e5e6e1] bg-white p-6">
                <div class="flex flex-wrap items-start justify-between gap-4"><h2 class="text-lg font-semibold">{{ $t('ui.visibility_over_time') }}</h2><div class="inline-flex border border-[#dfe4dc] p-0.5" role="group" :aria-label="$t('ui.visibility_over_time')"><button v-for="period in visibilityPeriods" :key="period" @click="visibilityPeriod = period" :aria-pressed="visibilityPeriod === period" :class="['px-3 py-1.5 text-xs font-medium', visibilityPeriod === period ? 'bg-[#1f5c4d] text-white' : 'text-[#68716f] hover:bg-[#f5f7f2]']">{{ $t(`ui.visibility_${period}`) }}</button></div></div>
                <div v-if="visibilityPoints.length" class="mt-6"><div class="flex gap-3"><div class="flex h-48 w-8 shrink-0 flex-col justify-between text-right text-[10px] leading-none text-[#9ba39f]"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><div class="min-w-0 flex-1"><div class="relative h-48 border-b border-l border-[#edf0ea]"><div class="absolute inset-0 flex flex-col justify-between"><i v-for="line in 5" :key="line" class="border-t border-dashed border-[#edf0ea]"></i></div><svg class="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" :aria-label="$t('ui.visibility_over_time')"><polyline :points="visibilityLine" fill="none" stroke="#1f5c4d" stroke-width="1.5" vector-effect="non-scaling-stroke"/><circle v-for="(point, index) in visibilityPoints" :key="point.timestamp" :cx="visibilityPoints.length < 2 ? 50 : index / (visibilityPoints.length - 1) * 100" :cy="100 - point.score" r="1.5" fill="#9ac276" stroke="white" stroke-width=".6" vector-effect="non-scaling-stroke"><title>{{ point.label }}: {{ point.score }}%</title></circle></svg></div><div class="mt-2 flex justify-between gap-2 text-[10px] text-[#9ba39f]"><span v-for="(point, index) in visibilityPoints" v-show="index === 0 || index === visibilityPoints.length - 1 || (visibilityPoints.length < 8)" :key="point.timestamp">{{ point.label }}</span></div></div></div></div><p v-else class="grid h-48 place-items-center text-sm text-[#9ba39f]">{{ $t('ui.no_snapshots_yet') }}</p>
              </section>
              <section class="border border-[#e5e6e1] bg-white p-6"><div class="flex items-start justify-between gap-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.provider_mention_rates') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.provider_mention_rates_description') }}</p></div><BarChart3 class="h-4 w-4 shrink-0 text-[#9ab36e]" /></div><div class="mt-5 space-y-4"><div v-for="provider in providerMentionRates" :key="provider.id"><div class="mb-1.5 flex items-center justify-between gap-3 text-sm"><span class="truncate font-medium">{{ provider.name }}</span><span class="shrink-0 text-[#68716f]">{{ provider.rate === null ? '—' : `${provider.rate}%` }} <span class="text-xs text-[#9ba39f]">({{ provider.mentions }}/{{ provider.total }})</span></span></div><div class="h-1.5 bg-[#edf0ea]"><div class="h-full bg-[#1f5c4d]" :style="{ width: `${provider.rate || 0}%` }"></div></div></div><p v-if="!providerMentionRates.length" class="py-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.no_provider_runs_yet') }}</p></div></section>
            </div>
            <div class="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]"><section class="border border-[#e5e6e1] bg-white p-6"><div class="flex items-start justify-between gap-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.prompt_activity') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.daily_ai_mentions_over_the_last_year') }}</p></div><span class="text-xs text-[#68716f]">{{ $t('ui.less') }} <span class="mx-1 inline-flex gap-1 align-middle"><i v-for="level in 5" :key="level" :class="['h-3 w-3 rounded-[2px]', `activity-level-${level - 1}`]"></i></span> {{ $t('ui.more') }}</span></div><div class="mt-5 overflow-x-auto pb-1"><div class="min-w-[680px]"><div class="mb-1 ml-10 grid grid-cols-[repeat(53,minmax(0,1fr))] text-[10px] text-[#9ba39f]"><span v-for="(week, index) in activityCalendar" :key="index" class="truncate">{{ week[0]?.month }}</span></div><div class="flex gap-2"><div class="grid w-8 shrink-0 grid-rows-7 text-[10px] text-[#9ba39f]"><span>{{ $t('ui.mon') }}</span><span></span><span>{{ $t('ui.wed') }}</span><span></span><span>{{ $t('ui.fri') }}</span><span></span><span></span></div><div class="grid flex-1 grid-flow-col grid-rows-7 gap-1"><div v-for="day in activityCalendar.flat()" :key="day.key" :title="t('messages.mentionTitle', { date: day.label, count: day.count })" :class="['h-3 min-w-0 rounded-[2px] sm:h-3.5', `activity-level-${day.level}`]"></div></div></div></div></div><div class="mt-3 flex items-center justify-between text-xs text-[#9ba39f]"><span>{{ $t('ui.based_on_recorded_brand_mentions') }}</span><span>{{ $t('messages.mentionsTracked', { count: mentionedActivityCount }) }}</span></div></section><section class="border border-[#e5e6e1] bg-white p-6"><div class="flex items-start justify-between gap-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.mentioned_websites') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.websites_cited_in_mentioned_answers') }}</p></div><ExternalLink class="h-4 w-4 shrink-0 text-[#9ab36e]" /></div><div v-if="mentionedWebsites.length" class="mt-4 space-y-2"><a v-for="source in pagedMentionedWebsites" :key="source.url" :href="source.url" :title="source.url" target="_blank" rel="noreferrer" class="group flex items-start gap-2 rounded-lg border border-[#edf0ea] px-3 py-2.5 text-sm text-[#1f5c4d] hover:border-[#b7d38d] hover:bg-[#f7faf4]"><span class="min-w-0 flex-1 break-all">{{ source.url }}</span><ExternalLink class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9ab36e] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></a><div v-if="mentionedWebsitePageCount > 1" class="mt-4 flex items-center justify-between border-t border-[#edf0ea] pt-3"><button :disabled="mentionedWebsitePage === 1" @click="mentionedWebsitePage--" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.previous_page') }}</button><span class="text-xs text-[#9ba39f]">{{ mentionedWebsitePage }} / {{ mentionedWebsitePageCount }}</span><button :disabled="mentionedWebsitePage === mentionedWebsitePageCount" @click="mentionedWebsitePage++" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.next_page') }}</button></div></div><p v-else class="mt-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.no_mentioned_websites_yet') }}</p></section></div>
          </section>
          <section v-if="tab === 'results' && selectedBrand" class="mt-8 space-y-6">
            <div><p class="text-sm text-[#68716f]">{{ $t('ui.geo_results_description') }}</p><p v-if="data.focusedResults" class="mt-3 inline-flex rounded-full bg-[#edf4e8] px-3 py-1.5 text-xs font-medium text-[#1f5c4d]">{{ $t('ui.showing_collection_results') }}</p></div>
            <PromptRunResults :brand-id="selectedBrand.id" :notification-id="data.focusedResults?.notificationId" :runs="data.runs" :prompts="data.prompts" :brand-name="selectedBrand?.name" :brand-domain="selectedBrand?.domain" @optimize-prompt="optimizePromptFromResults" />
          </section>
          <section v-if="tab === 'prompts'" class="mt-8 grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
            <div class="border border-[#e5e6e1] bg-white">
              <div class="border-b border-[#edf0ea] p-5">
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <h2 class="text-lg font-semibold">{{ $t('ui.prompt_universe') }}</h2>
                    <p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.prompt_library_description') }}</p>
                  </div>
                  <span class="rounded-full bg-[#edf4e8] px-2 py-1 text-xs font-semibold text-[#356b42]">{{ $t('messages.libraryPrompts', { count: promptLibraryTotal }) }}</span>
                </div>
                <div class="mt-4 flex gap-2">
                  <label class="relative flex-1">
                    <Search class="absolute left-3 top-2.5 h-4 w-4 text-[#9ba39f]" />
                    <input v-model="promptSearch" :placeholder="$t('ui.filter_prompts')" class="w-full border border-[#dfe4dc] py-2 pl-9 pr-3 text-sm" />
                  </label>
                  <select v-model="promptCategory" class="border border-[#dfe4dc] bg-white px-2 text-xs">
                    <option value="all">{{ $t('ui.all_topics') }}</option>
                    <option v-for="category in allCategories" :key="category" :value="category">{{ category }}</option>
                  </select>
                </div>
              </div>
              <div v-if="promptLibraryLoading" class="p-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.loading_brand_data') }}</div><div v-else class="divide-y divide-[#edf0ea]">
                <div v-for="item in filteredLibraryPrompts" :key="item.id" class="flex items-start gap-3 p-4 hover:bg-[#fafbf9]">
                  <input type="checkbox" :checked="item.isActive" :disabled="Boolean(savingPromptId)" :aria-label="$t('ui.add_prompt_to_tracking')" class="mt-1" @change="setPromptTracking(item, $event)" />
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-medium">{{ item.text }}</p>
                    <p class="mt-1 text-xs text-[#9ba39f]">{{ item.category }}<span v-if="item.intent"> · {{ item.intent }}</span></p>
                  </div>
                  <button type="button" :disabled="Boolean(savingPromptId)" :aria-label="$t('ui.delete_prompt_from_library')" :title="$t('ui.delete_prompt_from_library')" @click="deletePromptFromLibrary(item)" class="grid h-8 w-8 shrink-0 place-items-center text-[#8b9290] hover:bg-[#fff0ed] hover:text-[#b45344] disabled:cursor-wait disabled:opacity-40">
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
                <p v-if="!filteredLibraryPrompts.length" class="p-8 text-center text-sm text-[#9ba39f]">{{ promptLibraryTotal ? $t('ui.no_prompts_match_this_filter') : $t('ui.no_saved_prompts') }}</p>
                <div v-if="promptLibraryPageCount > 1" class="flex items-center justify-between border-t border-[#edf0ea] px-4 py-3"><button :disabled="promptLibraryPage === 1" @click="loadPromptLibrary(promptLibraryPage - 1)" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.previous_page') }}</button><span class="text-xs text-[#9ba39f]">{{ promptLibraryPage }} / {{ promptLibraryPageCount }}</span><button :disabled="promptLibraryPage === promptLibraryPageCount" @click="loadPromptLibrary(promptLibraryPage + 1)" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.next_page') }}</button></div>
              </div>
            </div>
            <div class="border border-[#e5e6e1] bg-white p-5">
              <h2 class="text-lg font-semibold">{{ $t('ui.tracked_prompts') }}</h2>
              <p class="mt-1 text-xs text-[#8b9290]">{{ $t('messages.tracked', { count: trackedPromptCount }) }}</p>
              <p class="mt-2 text-xs leading-relaxed text-[#8b9290]">{{ $t('ui.tracked_prompts_description') }}</p>
              <div v-if="trackedPromptLoading" class="mt-4 p-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.loading_brand_data') }}</div><div v-else class="mt-4 divide-y divide-[#edf0ea]">
                <div v-for="item in trackedPrompts" :key="item.id" class="flex items-start gap-3 py-3">
                  <input type="checkbox" :checked="selectedRunPromptIds.includes(item.id)" :disabled="Boolean(savingPromptId)" :aria-label="$t('ui.select_prompt_for_run')" class="mt-1" @change="setPromptForRun(item, $event)" />
                  <div class="min-w-0">
                    <p class="text-sm font-medium">{{ item.text }}</p>
                    <p class="mt-1 text-xs text-[#9ba39f]">{{ item.category }}<span v-if="item.intent"> · {{ item.intent }}</span></p>
                  </div>
                  <button type="button" :disabled="Boolean(savingPromptId)" :aria-label="$t('ui.remove_tracked_prompt')" :title="$t('ui.remove_tracked_prompt')" @click="removeTrackedPrompt(item)" class="ml-auto grid h-8 w-8 shrink-0 place-items-center text-[#8b9290] hover:bg-[#fff0ed] hover:text-[#b45344] disabled:cursor-wait disabled:opacity-40">
                    <X class="h-4 w-4" />
                  </button>
                </div>
                <p v-if="!trackedPromptCount" class="py-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.your_selected_prompts_will_appear_here') }}</p>
                <div v-if="trackedPromptPageCount > 1" class="flex items-center justify-between border-t border-[#edf0ea] pt-3"><button :disabled="trackedPromptPage === 1" @click="loadTrackedPrompts(trackedPromptPage - 1)" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.previous_page') }}</button><span class="text-xs text-[#9ba39f]">{{ trackedPromptPage }} / {{ trackedPromptPageCount }}</span><button :disabled="trackedPromptPage === trackedPromptPageCount" @click="loadTrackedPrompts(trackedPromptPage + 1)" class="border border-[#dfe4dc] px-2.5 py-1.5 text-xs text-[#68716f] disabled:cursor-not-allowed disabled:opacity-40">{{ $t('ui.next_page') }}</button></div>
              </div>
            </div>
          </section>
          <section v-if="tab === 'llms'" class="mt-8 grid gap-6 xl:grid-cols-[.85fr_1.15fr]"><div class="border border-[#e5e6e1] bg-white p-5 sm:p-6"><div class="flex items-start gap-3"><div class="grid h-10 w-10 shrink-0 place-items-center bg-[#edf4e8] text-[#1f5c4d]"><FileText class="h-5 w-5" /></div><div><h2 class="text-lg font-semibold">{{ $t('ui.generate_llms_txt') }}</h2><p class="mt-1 text-sm leading-relaxed text-[#68716f]">{{ $t('ui.scan_your_product_page_and_turn_its_clearest_facts_into_a_concise_source_for_ai_systems') }}</p></div></div><form class="mt-6 space-y-4" @submit.prevent="generateLlms"><label class="block"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.product_url') }}</span><input v-model="llmsForm.url" required type="url" placeholder="https://example.com" class="w-full border border-[#dfe4dc] px-3 py-2.5 text-sm" /></label><label class="block"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.product_type') }}</span><select v-model="llmsForm.type" class="w-full border border-[#dfe4dc] bg-white px-3 py-2.5 text-sm"><option value="saas">{{ $t('ui.saas_software') }}</option><option value="ecommerce">{{ $t('ui.e_commerce_product') }}</option><option value="service">{{ $t('ui.service_business') }}</option><option value="media">{{ $t('ui.publisher_media') }}</option><option value="docs">{{ $t('ui.documentation_developer_product') }}</option></select></label><button :disabled="llmsLoading" class="inline-flex w-full items-center justify-center gap-2 bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{{ llmsLoading ? t('ui.scanning_product_page') : t('ui.generate_llms_txt') }}</button></form><p v-if="llmsError" class="mt-4 border border-[#efd3cd] bg-[#fff8f6] p-3 text-sm text-[#b45344]">{{ llmsError }}</p><p class="mt-5 text-xs leading-relaxed text-[#8b9290]">{{ $t('ui.the_generator_uses_the_page_title_description_headings_and_relevant_internal_links_review_claims_before_publishing') }}</p></div><div class="border border-[#e5e6e1] bg-white"><div class="flex items-center justify-between border-b border-[#edf0ea] px-5 py-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.your_llms_txt') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.a_draft_you_can_edit_copy_and_publish_at_your_domain_root') }}</p></div><div class="flex gap-2"><button :disabled="!llmsContent" @click="copyLlms" :title="copied ? t('ui.copied') : t('ui.copy_llms_txt')" class="inline-flex items-center gap-1.5 border border-[#dfe4dc] px-3 py-2 text-xs font-semibold disabled:opacity-40"><Check v-if="copied" class="h-3.5 w-3.5" /><Clipboard v-else class="h-3.5 w-3.5" />{{ copied ? t('ui.copied') : t('ui.copy') }}</button><button :disabled="!llmsContent" @click="downloadLlms" :title="$t('ui.download_llms_txt')" class="inline-flex items-center gap-1.5 bg-[#edf4e8] px-3 py-2 text-xs font-semibold text-[#1f5c4d] disabled:opacity-40"><Download class="h-3.5 w-3.5" />{{ $t('ui.download') }}</button></div></div><textarea v-model="llmsContent" :aria-label="$t('ui.generated_llms_txt_content')" :placeholder="$t('ui.your_generated_llms_txt_will_appear_here')" class="min-h-[560px] w-full resize-y border-0 px-5 py-4 font-mono text-xs leading-relaxed text-[#17201f] outline-none placeholder:text-[#9ba39f]"></textarea></div></section>
          <section v-if="tab === 'geo-check'" class="mt-8 space-y-6">
            <form class="flex flex-col gap-3 border border-[#e5e6e1] bg-white p-5 sm:flex-row sm:items-end" @submit.prevent="runGeoCheck">
              <label class="min-w-0 flex-1"><span class="mb-1.5 block text-xs font-semibold uppercase tracking-[.12em] text-[#68716f]">{{ $t('ui.geo_check_site_url') }}</span><input v-model="geoCheckUrl" required type="url" placeholder="https://example.com" class="w-full border border-[#dfe4dc] px-3 py-2.5 text-sm" /></label>
              <button :disabled="geoCheckLoading" class="inline-flex items-center justify-center gap-2 bg-[#1f5c4d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><ShieldCheck class="h-4 w-4" />{{ geoCheckLoading ? $t('ui.geo_check_scanning') : $t('ui.geo_check_run') }}</button>
            </form>
            <p v-if="geoCheckError" class="border border-[#efd3cd] bg-[#fff8f6] p-4 text-sm text-[#b45344]">{{ geoCheckError }}</p>
            <template v-if="geoCheckReport">
              <section class="flex flex-col gap-5 border border-[#dfe4dc] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0"><p class="text-xs font-semibold uppercase tracking-[.14em] text-[#568167]">{{ $t('ui.geo_check_report') }}</p><a :href="geoCheckReport.url" target="_blank" rel="noreferrer" class="mt-2 inline-flex max-w-full items-center gap-2 text-sm font-semibold text-[#1f5c4d] underline underline-offset-2"><span class="truncate">{{ geoCheckReport.url }}</span><ExternalLink class="h-3.5 w-3.5 shrink-0" /></a><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.geo_check_checked_at') }} {{ new Date(geoCheckReport.checkedAt).toLocaleString(locale) }}</p></div>
                <div class="shrink-0 text-right"><p class="text-3xl font-semibold">{{ geoCheckReport.score }}<span class="text-base font-normal text-[#9ba39f]">/100</span></p><p class="text-xs text-[#68716f]">{{ $t('ui.geo_check_passed_count', { passed: geoCheckReport.passed, total: geoCheckReport.total }) }}</p></div>
              </section>
              <div class="space-y-5">
                <section v-for="dimension in geoCheckReport.dimensions" :key="dimension.id" class="border border-[#e5e6e1] bg-white">
                  <div class="flex items-center justify-between gap-3 border-b border-[#edf0ea] px-5 py-4"><h2 class="text-base font-semibold">{{ dimension.title }}</h2><span class="text-xs text-[#8b9290]">{{ dimension.findings.filter((item: any) => item.status === 'pass').length }}/{{ dimension.findings.length }}</span></div>
                  <ul class="divide-y divide-[#edf0ea]"><li v-for="item in dimension.findings" :key="item.label" class="flex gap-3 px-5 py-4"><span :class="['mt-0.5 grid h-5 w-5 shrink-0 place-items-center', item.status === 'pass' ? 'bg-[#e8f6d4] text-[#356b42]' : item.status === 'partial' ? 'bg-[#fff4d7] text-[#9a6a18]' : 'bg-[#fff0ed] text-[#b45344']"><Check v-if="item.status === 'pass'" class="h-3.5 w-3.5" /><span v-else class="text-xs font-bold">{{ item.status === 'partial' ? '!' : '×' }}</span></span><div class="min-w-0"><p class="text-sm font-medium">{{ item.label }}</p><p class="mt-1 break-words text-xs leading-relaxed text-[#68716f]">{{ item.evidence }}</p><p v-if="item.recommendation" class="mt-2 break-words border-l-2 border-[#9ab36e] pl-2 text-xs leading-relaxed text-[#53645c]"><span class="font-semibold">{{ $t('ui.geo_check_suggestion') }}：</span>{{ item.recommendation }}</p></div><span class="ml-auto shrink-0 text-xs font-medium" :class="item.status === 'pass' ? 'text-[#356b42]' : item.status === 'partial' ? 'text-[#9a6a18]' : 'text-[#b45344]'">{{ item.status === 'pass' ? $t('ui.geo_check_pass') : item.status === 'partial' ? $t('ui.geo_check_partial') : $t('ui.geo_check_missing') }}</span></li></ul>
                </section>
              </div>
            </template>
          </section>
          <section v-if="tab === 'content'" class="mt-8 space-y-5">
            <div class="grid gap-5 xl:grid-cols-[.72fr_1.28fr]">
              <section class="border border-[#e5e6e1] bg-white"><header class="border-b border-[#edf0ea] px-5 py-4"><div class="flex items-center justify-between"><h2 class="text-lg font-semibold">{{ $t('ui.content_prompts') }}</h2><span class="text-xs text-[#8b9290]">{{ contentPrompts.length }}</span></div><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.content_prompts_description') }}</p><div class="mt-4 flex flex-wrap gap-1 border-b border-[#e5e6e1]" role="group" :aria-label="$t('ui.content_prompt_filter')"><button v-for="filter in contentPromptFilters" :key="filter.value" type="button" :aria-pressed="contentPromptFilter === filter.value" @click="contentPromptFilter = filter.value" :class="contentPromptFilter === filter.value ? 'border-b-2 border-[#1f5c4d] text-[#1f5c4d]' : 'border-b-2 border-transparent text-[#68716f] hover:text-[#1f5c4d]'" class="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold"><span>{{ filter.label }}</span><span class="text-[10px] opacity-70">{{ filter.count }}</span></button></div></header>
                <div v-if="!filteredContentPrompts.length" class="p-8 text-center text-sm text-[#8b9290]">{{ contentPrompts.length ? $t('ui.content_no_prompts_in_filter') : $t('ui.content_no_prompts') }}</div><div v-else class="max-h-[520px] divide-y divide-[#edf0ea] overflow-y-auto"><label v-for="prompt in filteredContentPrompts" :key="prompt.id" class="flex cursor-pointer items-start gap-3 p-4 hover:bg-[#fafbf9]" :class="contentPromptId === prompt.id ? 'bg-[#f4f8f0]' : ''"><input v-model="contentPromptId" type="radio" name="content-prompt" :value="prompt.id" :disabled="contentGenerating" class="mt-1 h-4 w-4 accent-[#1f5c4d]" /><span class="min-w-0"><span class="block text-sm font-medium leading-5">{{ prompt.text }}</span><span class="mt-1 inline-block bg-[#f1f4ee] px-2 py-0.5 text-[10px] font-semibold text-[#356b42]">{{ $t(`ui.content_prompt_status_${prompt.status}`) }}</span><span class="mt-1 block text-xs text-[#8b9290]">{{ prompt.category }}<template v-if="prompt.intent"> · {{ prompt.intent }}</template><template v-if="prompt.latestAt"> · {{ new Date(prompt.latestAt).toLocaleDateString(locale.value) }}</template></span></span></label></div>
              </section>
              <section class="border border-[#e5e6e1] bg-white"><header class="border-b border-[#edf0ea] px-5 py-4"><h2 class="text-lg font-semibold">{{ $t('ui.content_article_editor') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.content_article_editor_description') }}</p></header><div class="p-5">
                <div v-if="contentPromptId" class="mb-4 flex items-start justify-between gap-3 border-l-2 border-[#9ac276] pl-3"><div><p class="text-xs font-semibold text-[#68716f]">{{ $t('ui.content_selected_prompt') }}</p><p class="mt-1 text-sm leading-5">{{ selectedContentPrompt?.text }}</p><span v-if="selectedContentPrompt" class="mt-1 inline-block bg-[#f1f4ee] px-2 py-0.5 text-[10px] font-semibold text-[#356b42]">{{ $t(`ui.content_prompt_status_${selectedContentPrompt.status}`) }}</span></div><button type="button" :disabled="contentGenerating" :title="$t('ui.content_clear_prompt')" :aria-label="$t('ui.content_clear_prompt')" class="grid h-8 w-8 shrink-0 place-items-center border border-[#dfe4dc] text-[#68716f] hover:bg-[#f5f6f3] disabled:opacity-40" @click="contentPromptId = ''"><X class="h-4 w-4" /></button></div>
                <div v-else class="mb-4 border-l-2 border-[#c5cec4] pl-3"><p class="text-xs font-semibold text-[#68716f]">{{ $t('ui.content_general_mode') }}</p><p class="mt-1 text-sm leading-5 text-[#68716f]">{{ $t('ui.content_general_mode_description') }}</p></div>
                <div class="mb-4"><label for="content-language" class="block text-sm font-medium text-[#34413b]">{{ $t('ui.content_article_language') }}</label><select id="content-language" v-model="contentLanguage" :disabled="contentGenerating" aria-describedby="content-language-hint" class="mt-2 w-full border border-[#dfe4dc] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#568167] disabled:bg-[#f5f6f3] sm:w-64"><option v-for="language in contentLanguages" :key="language.value" :value="language.value">{{ language.label }}</option></select><p id="content-language-hint" class="mt-2 text-xs text-[#8b9290]">{{ $t('ui.content_article_language_hint') }}</p></div>
                <textarea v-model="contentEditorBody" :disabled="contentGenerating" :aria-label="$t('ui.content_article_editor')" :placeholder="$t(contentPromptId ? 'ui.content_article_placeholder' : 'ui.content_article_general_placeholder')" class="min-h-[320px] w-full resize-y border border-[#dfe4dc] px-4 py-3 text-sm leading-6 outline-none focus:border-[#568167] disabled:bg-[#f5f6f3]" />
                <div v-if="contentGenerating" class="mt-4 border border-[#dfe8d8] bg-[#f7faf4] p-4" role="status" aria-live="polite" aria-busy="true"><div class="flex items-center gap-3"><Activity class="h-5 w-5 shrink-0 animate-pulse text-[#1f5c4d]" /><div class="min-w-0 flex-1"><p class="text-sm font-semibold text-[#1f5c4d]">{{ contentProgressStage === 1 && !contentPromptId ? $t('ui.content_progress_general') : $t(`ui.content_progress_${contentProgressStage}`) }}</p><p class="mt-1 text-xs text-[#68716f]">{{ $t('ui.content_progress_wait') }}</p></div></div><div class="mt-3 h-1.5 overflow-hidden bg-[#dfe8d8]"><div class="content-generation-bar h-full w-1/3 bg-[#1f5c4d]"></div></div></div>
                <div class="mt-4 flex flex-wrap justify-end gap-2"><button type="button" :disabled="(!contentPromptId && !contentEditorBody.trim()) || contentGenerating || !!deletingContentDraftId" @click="generateContentDraft" class="inline-flex items-center gap-2 bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"><Sparkles class="h-4 w-4" />{{ contentGenerating ? $t('ui.content_generating') : $t('ui.content_generate') }}</button></div>
                <p v-if="contentError" role="alert" class="mt-4 text-sm text-[#b45344]">{{ contentError }}</p><p v-if="contentSuccess" role="status" class="mt-4 text-sm text-[#356b42]">{{ contentSuccess }}</p>
              </div></section>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3 border border-b-0 border-[#e5e6e1] bg-white px-5 py-3"><label class="flex items-center gap-2 text-xs text-[#68716f]"><span>{{ $t('ui.content_article_language') }}</span><select v-model="contentDraftLocale" :disabled="contentLoading" class="border border-[#dfe4dc] bg-white px-2.5 py-1.5" @change="changeContentDraftLocale"><option value="">{{ $t('ui.content_all_languages') }}</option><option v-for="language in contentLanguages" :key="language.value" :value="language.value">{{ language.label }}</option></select></label><button type="button" :disabled="contentLoading" :title="$t('ui.refresh_content_drafts')" class="grid h-9 w-9 place-items-center border border-[#dfe4dc] text-[#568167] disabled:opacity-40" @click="loadContentDrafts()"><RefreshCw :class="['h-4 w-4', contentLoading ? 'animate-spin' : '']" /></button></div>
            <section class="border border-[#e5e6e1] bg-white"><div class="flex items-center justify-between border-b border-[#edf0ea] px-5 py-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.content_saved_drafts') }}</h2><p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.content_saved_drafts_description') }}</p></div></div><div v-if="contentLoading && !contentDrafts.length" class="p-8 text-center text-sm text-[#68716f]">{{ $t('ui.content_loading') }}</div><div v-else-if="!contentDrafts.length" class="p-8 text-center text-sm text-[#8b9290]">{{ $t('ui.content_no_drafts') }}</div><div v-else class="divide-y divide-[#edf0ea]"><div v-for="(draft, index) in contentDrafts" :key="draft.id || index" class="flex items-center pr-5 hover:bg-[#fafbf9]"><button type="button" class="flex min-w-0 flex-1 items-center gap-4 px-5 py-4 text-left" @click="editContentDraft(draft)"><span class="grid h-9 w-9 shrink-0 place-items-center bg-[#edf4e8] text-[#1f5c4d]"><FileText class="h-4 w-4" /></span><span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-2"><span class="min-w-0 truncate text-sm font-medium">{{ contentDraftPrompt(draft) }}</span><span v-if="draft.locale" class="inline-flex shrink-0 items-center gap-1 rounded bg-[#edf4e8] px-2 py-0.5 text-xs font-medium text-[#1f5c4d]" :title="$t('ui.content_article_language')"><Globe2 class="h-3 w-3" />{{ contentLanguageLabel(draft.locale) }}</span></span><span class="mt-1 block text-xs text-[#8b9290]">{{ draft.title || draft.headline || $t('ui.content_untitled') }}<span v-if="draft.createdAt"> · {{ new Date(draft.createdAt).toLocaleString(locale.value) }}</span></span></span><ChevronRight class="h-4 w-4 shrink-0 text-[#8b9290]" /></button><button type="button" :disabled="!draft.id || !!deletingContentDraftId || contentSaving || contentGenerating" :title="$t('ui.delete')" :aria-label="$t('ui.content_delete_draft', { title: draft.title || draft.headline || $t('ui.content_untitled') })" class="grid h-9 w-9 shrink-0 place-items-center border border-[#dfe4dc] text-[#b45344] hover:bg-[#fff3f0] disabled:opacity-40" @click="deleteContentDraft(draft)"><RefreshCw v-if="deletingContentDraftId === String(draft.id)" class="h-4 w-4 animate-spin" /><Trash2 v-else class="h-4 w-4" /></button></div></div><div v-if="contentDraftPageCount > 1" class="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ea] px-5 py-3"><label class="flex items-center gap-2 text-xs text-[#68716f]">{{ $t('ui.results_page_size') }}<select v-model="contentDraftPageSize" :disabled="contentLoading" class="border border-[#dfe4dc] bg-white px-2 py-1.5" @change="changeContentDraftPageSize"><option :value="10">10</option><option :value="20">20</option><option :value="50">50</option></select></label><div class="flex items-center gap-3 text-xs text-[#68716f]"><button type="button" :disabled="contentLoading || contentDraftPage <= 1" class="border border-[#dfe4dc] px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-40" @click="changeContentDraftPage(contentDraftPage - 1)">{{ $t('ui.previous_page') }}</button><span>{{ $t('ui.results_page', { page: contentDraftPage, pages: contentDraftPageCount }) }}</span><button type="button" :disabled="contentLoading || contentDraftPage >= contentDraftPageCount" class="border border-[#dfe4dc] px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-40" @click="changeContentDraftPage(contentDraftPage + 1)">{{ $t('ui.next_page') }}</button></div></div></section>
          </section>
          <div v-if="contentDrawerOpen && selectedContentDraft" class="fixed inset-0 z-30 flex justify-end bg-[#17201f]/35" role="presentation" @keydown.esc="closeContentDrawer" @click.self="closeContentDrawer">
            <aside class="flex h-full w-full max-w-2xl flex-col border-l border-[#e5e6e1] bg-white shadow-2xl" role="dialog" aria-modal="true" :aria-label="$t('ui.content_saved_article')">
              <header class="flex items-start justify-between gap-4 border-b border-[#edf0ea] px-5 py-4 sm:px-7"><div class="min-w-0"><p class="text-xs font-semibold text-[#568167]">{{ $t('ui.content_saved_article') }}</p><h2 class="mt-1 truncate text-lg font-semibold">{{ selectedContentDraft.title || selectedContentDraft.headline || $t('ui.content_untitled') }}</h2><p class="mt-1 line-clamp-2 text-xs leading-5 text-[#68716f]">{{ contentDraftPrompt(selectedContentDraft) }}</p></div><button type="button" :title="$t('ui.close')" :aria-label="$t('ui.close')" @click="closeContentDrawer" class="grid h-9 w-9 shrink-0 place-items-center border border-[#dfe4dc] text-[#68716f] hover:bg-[#f5f7f2]"><X class="h-4 w-4" /></button></header>
              <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7"><p class="mb-3 text-xs text-[#8b9290]">{{ selectedContentDraft.createdAt ? new Date(selectedContentDraft.createdAt).toLocaleString(locale.value) : '' }}<span v-if="selectedContentDraft.locale"> · {{ contentLanguageLabel(selectedContentDraft.locale) }}</span></p><textarea v-model="contentBody" :aria-label="$t('ui.content_saved_article')" class="min-h-[55vh] w-full resize-y border border-[#dfe4dc] px-4 py-3 text-sm leading-6 outline-none focus:border-[#568167]" /></div>
              <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ea] px-5 py-4 sm:px-7"><p v-if="contentError" role="alert" class="w-full text-sm text-[#b45344]">{{ contentError }}</p><p v-else-if="contentSuccess" role="status" class="w-full text-sm text-[#356b42]">{{ contentSuccess }}</p><span v-else class="text-xs text-[#8b9290]">{{ $t('ui.content_drawer_edit_hint') }}</span><div class="ml-auto flex gap-2"><button type="button" @click="copyContentDraft({ content: contentBody, id: contentDraftId })" class="inline-flex items-center gap-2 border border-[#dfe4dc] px-3 py-2.5 text-sm font-semibold"><Copy class="h-4 w-4" />{{ $t('ui.copy') }}</button><button type="button" :disabled="contentSaving || !!deletingContentDraftId" @click="saveContentDraft" class="inline-flex items-center gap-2 bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"><Check class="h-4 w-4" />{{ contentSaving ? $t('ui.saving') : $t('ui.content_save_changes') }}</button></div></footer>
            </aside>
          </div>
          <section v-if="tab === 'competitors'" class="mt-8 space-y-5">
            <div class="border border-[#e5e6e1] bg-white p-5 sm:p-6"><div class="flex items-start justify-between gap-4"><div><h2 class="text-lg font-semibold">{{ $t('ui.competitor_monitor') }}</h2><p class="mt-1 max-w-2xl text-sm text-[#68716f]">{{ $t('ui.competitor_monitor_description') }}</p></div><button type="button" :disabled="competitorLoading || competitorSaving" :title="$t('ui.refresh_competitor_monitor')" @click="loadCompetitorMonitor()" class="grid h-9 w-9 shrink-0 place-items-center border border-[#dfe4dc] text-[#568167] disabled:opacity-40"><Activity :class="['h-4 w-4', competitorLoading ? 'animate-pulse' : '']" /></button></div>
              <form class="mt-5 flex flex-col gap-2 sm:flex-row" @submit.prevent="addCompetitorWebsite"><input v-model="competitorWebsiteInput" :disabled="competitorSaving || competitorLoading || competitorWebsites.length >= 20" type="url" required :placeholder="$t('ui.competitor_website_placeholder')" class="min-w-0 flex-1 border border-[#dfe4dc] px-3 py-2.5 text-sm disabled:bg-[#f5f6f3]" /><button :disabled="competitorSaving || competitorLoading || !competitorWebsiteInput.trim() || competitorWebsites.length >= 20" class="inline-flex items-center justify-center gap-2 bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"><Plus class="h-4 w-4" />{{ $t('ui.add_and_analyze_competitor') }}</button></form>
              <div v-if="competitorWebsites.length" class="mt-4 divide-y divide-[#edf0ea] border-y border-[#edf0ea]"><div v-for="website in competitorWebsites" :key="website" class="flex min-w-0 items-center gap-3 py-2.5"><Globe2 class="h-4 w-4 shrink-0 text-[#568167]" /><a :href="website" target="_blank" rel="noreferrer" class="min-w-0 flex-1 truncate text-sm text-[#356b42]">{{ website }}</a><span class="shrink-0 text-xs text-[#68716f]">{{ $t(competitorSaving && competitorWebsiteKey(website) === competitorAnalyzingWebsite ? 'ui.competitor_analyzing' : hasCompetitorAnalysis(website) ? 'ui.competitor_analyzed' : 'ui.competitor_pending_analysis') }}</span><button type="button" :disabled="competitorSaving || competitorLoading" :title="$t('ui.retry_competitor_analysis')" :aria-label="$t('ui.retry_competitor_analysis')" @click="reanalyzeCompetitorWebsite(website)" class="grid h-8 w-8 shrink-0 place-items-center text-[#568167] hover:bg-[#edf4e8] disabled:opacity-40"><RefreshCw :class="['h-4 w-4', competitorSaving && competitorWebsiteKey(website) === competitorAnalyzingWebsite ? 'animate-spin' : '']" /></button><button type="button" :disabled="competitorSaving || competitorLoading" :title="$t('ui.remove_competitor_website')" @click="removeCompetitorWebsite(website)" class="grid h-8 w-8 shrink-0 place-items-center text-[#8b9290] hover:bg-[#fff0ed] hover:text-[#b45344] disabled:opacity-40"><Trash2 class="h-4 w-4" /></button></div></div>
              <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p class="text-xs text-[#8b9290]">{{ $t('ui.competitor_website_limit', { count: competitorWebsites.length }) }}</p><p class="text-xs text-[#68716f]">{{ $t('ui.competitor_incremental_analysis_hint') }}</p></div>
              <div v-if="competitorSaving && competitorAnalyzingWebsite" class="mt-4 border border-[#dfe8d8] bg-[#f7faf4] p-4" role="status" aria-live="polite" aria-busy="true"><div class="flex items-center gap-3"><Activity class="h-5 w-5 shrink-0 animate-pulse text-[#1f5c4d]" /><div class="min-w-0"><p class="text-sm font-semibold text-[#1f5c4d]">{{ $t(`ui.competitor_save_progress_${competitorSaveStage}`) }}</p><p class="mt-1 text-xs text-[#68716f]">{{ competitorAnalyzingWebsite }}</p></div></div><div class="mt-3 h-1.5 overflow-hidden bg-[#dfe8d8]"><div class="competitor-analysis-bar h-full w-1/3 bg-[#1f5c4d]"></div></div></div>
              <p v-if="competitorError" role="alert" class="mt-3 text-sm text-[#b45344]">{{ competitorError }}</p><p v-if="competitorSuccess" role="status" class="mt-3 text-sm text-[#356b42]">{{ competitorSuccess }}</p>
            </div>
            <div v-if="competitorLoading && !competitorAnalysis.competitors.length" class="border border-[#e5e6e1] bg-white p-10 text-center text-sm text-[#68716f]">{{ $t('ui.loading_competitor_analysis') }}</div>
            <div v-else-if="!competitorAnalysis.competitors.length" class="border border-dashed border-[#cbd7c4] bg-white p-10 text-center"><Globe2 class="mx-auto h-7 w-7 text-[#568167]" /><h3 class="mt-3 font-semibold">{{ $t('ui.no_competitor_analysis_yet') }}</h3><p class="mt-1 text-sm text-[#68716f]">{{ $t('ui.no_competitor_analysis_description') }}</p></div>
            <div v-else class="space-y-4">
              <article v-for="item in competitorAnalysis.competitors" :key="item.url || item.website || item.domain || item.name" class="border border-[#e5e6e1] bg-white">
                <header class="border-b border-[#edf0ea] p-5"><h3 class="truncate font-semibold">{{ item.name || item.domain || item.url || item.website }}</h3><a :href="item.url || item.website || `https://${item.domain}`" target="_blank" rel="noreferrer" class="mt-1 block truncate text-xs text-[#568167]">{{ item.url || item.website || item.domain }}</a></header>
                <div class="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div><h4 class="text-xs font-semibold uppercase text-[#68716f]">{{ $t('ui.competitor_prompts') }}</h4><ul v-if="item.prompts?.length" class="mt-3 space-y-2"><li v-for="(promptText, index) in item.prompts" :key="index" class="border-l-2 border-[#9ac276] pl-3 text-sm leading-5">{{ typeof promptText === 'string' ? promptText : promptText.text }}</li></ul><p v-else class="mt-3 text-sm text-[#9ba39f]">{{ $t('ui.no_competitor_prompts') }}</p></div>
                  <div><h4 class="text-xs font-semibold uppercase text-[#68716f]">{{ $t('ui.competitor_brand_keywords') }}</h4><div v-if="item.brandKeywords?.length" class="mt-3 flex flex-wrap gap-2"><span v-for="(keyword, index) in item.brandKeywords" :key="index" class="border border-[#dfe4dc] px-2.5 py-1 text-xs">{{ typeof keyword === 'string' ? keyword : keyword.text }}</span></div><p v-else class="mt-3 text-sm text-[#9ba39f]">{{ $t('ui.no_competitor_brand_keywords') }}</p></div>
                  <div><h4 class="text-xs font-semibold uppercase text-[#68716f]">{{ $t('ui.competitor_long_tail_keywords') }}</h4><div v-if="item.longTailKeywords?.length" class="mt-3 flex flex-wrap gap-2"><span v-for="(keyword, index) in item.longTailKeywords" :key="index" class="border border-[#dfe4dc] px-2.5 py-1 text-xs">{{ typeof keyword === 'string' ? keyword : keyword.text }}</span></div><p v-else class="mt-3 text-sm text-[#9ba39f]">{{ $t('ui.no_competitor_long_tail_keywords') }}</p></div>
                  <div><h4 class="text-xs font-semibold uppercase text-[#68716f]">{{ $t('ui.competitor_mention_sources') }}</h4><ul v-if="item.mentionSources?.length" class="mt-3 space-y-2"><li v-for="(source, index) in item.mentionSources.map(competitorSource)" :key="`${source.url || source.label}-${index}`" class="min-w-0 text-sm leading-5"><a v-if="source.url" :href="source.url" target="_blank" rel="noreferrer" class="inline-flex max-w-full items-start gap-1.5 text-[#356b42] hover:underline"><span class="break-all">{{ source.label }}</span><ExternalLink class="mt-0.5 h-3.5 w-3.5 shrink-0" /></a><span v-else class="break-words text-[#68716f]">{{ source.label }}</span></li></ul><p v-else class="mt-3 text-sm text-[#9ba39f]">{{ $t('ui.no_competitor_sources') }}</p></div>
                </div>
                <footer class="border-t border-[#edf0ea] px-5 py-3 text-xs text-[#8b9290]">{{ $t('ui.analysis_updated_at') }}: {{ item.analyzedAt || competitorAnalysis.analyzedAt ? new Date(item.analyzedAt || competitorAnalysis.analyzedAt).toLocaleString(locale.value) : '—' }}</footer>
              </article>
            </div>
          </section>
        </template><div v-else class="mt-10 border border-dashed border-[#cbd7c4] bg-white p-12 text-center"><h2 class="text-lg font-semibold">{{ $t('ui.your_setup_is_not_complete') }}</h2><p class="mt-2 text-sm text-[#68716f]">{{ $t('dashboard.brandDescription') }}</p><button @click="openOnboarding" class="mt-5 bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white">{{ $t('ui.complete_setup') }}</button></div>
      </main></div></div>
    <div v-if="supplementModalOpen" class="fixed inset-0 z-20 grid place-items-center bg-[#17201f]/30 px-5"><section class="w-full max-w-2xl border border-[#e5e6e1] bg-white p-6 shadow-xl sm:p-7"><div class="flex items-start justify-between gap-4"><div><div class="flex items-center gap-2"><Sparkles class="h-5 w-5 text-[#568167]" /><h2 class="text-lg font-semibold">{{ $t('ui.ai_supplement_prompts') }}</h2></div><p class="mt-2 text-sm leading-relaxed text-[#68716f]">{{ $t('ui.ai_supplement_prompts_description') }}</p></div><button :disabled="supplementLoading || supplementSaving" @click="supplementModalOpen = false" :title="$t('ui.close')" class="disabled:opacity-30"><X class="h-4 w-4 text-[#68716f]" /></button></div><div v-if="supplementLoading" class="mt-6 border border-[#dfe8d8] bg-[#f7faf4] p-6 text-center"><Sparkles class="mx-auto h-6 w-6 animate-pulse text-[#568167]" /><p class="mt-3 text-sm text-[#568167]">{{ $t('ui.generating_supplement_prompts') }}</p></div><template v-else><div v-if="supplementSuggestions.length" class="mt-6 max-h-80 divide-y divide-[#edf0ea] overflow-y-auto border border-[#e5e6e1]"><label v-for="item in supplementSuggestions" :key="item.text" class="flex cursor-pointer gap-3 p-4 hover:bg-[#fafbf9]"><input v-model="item.selected" type="checkbox" class="mt-1" /><span class="min-w-0"><span class="block text-sm font-medium">{{ item.text }}</span><span class="mt-1 inline-block rounded-full bg-[#f1f4ee] px-2 py-0.5 text-[10px] font-medium text-[#568167]">{{ item.category }}<span v-if="item.intent"> · {{ item.intent }}</span></span></span></label></div><p v-if="supplementSuggestions.length" class="mt-3 text-xs text-[#8b9290]">{{ $t('ui.supplement_prompts_review_hint') }}</p><p v-if="supplementError" class="mt-4 border border-[#efd3cd] bg-[#fff8f6] p-3 text-sm text-[#b45344]">{{ supplementError }}</p><div class="mt-6 flex justify-end gap-2"><button @click="supplementModalOpen = false" class="border border-[#dfe4dc] px-4 py-2.5 text-sm font-semibold">{{ $t('ui.cancel') }}</button><button v-if="supplementSuggestions.length" :disabled="supplementSaving || !supplementSuggestions.some((item: any) => item.selected)" @click="addSupplementPrompts" class="bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">{{ supplementSaving ? $t('ui.saving') : $t('ui.add_selected_to_library') }}</button></div></template></section></div>
    <div v-if="showPrompt" class="fixed inset-0 z-20 grid place-items-center bg-[#17201f]/30 px-5"><section class="w-full max-w-lg border border-[#e5e6e1] bg-white p-6 shadow-xl"><div class="flex items-center justify-between"><h2 class="text-lg font-semibold">{{ $t('ui.add_prompt_to_library') }}</h2><button @click="showPrompt = false" :title="$t('ui.close')"><X class="h-4 w-4 text-[#68716f]" /></button></div><form class="mt-5 space-y-4" @submit.prevent="createPrompt"><textarea v-model="promptForm.text" required :placeholder="$t('ui.what_question_should_ai_answer')" class="min-h-24 w-full border border-[#dfe4dc] px-4 py-3 text-sm" /><div class="grid grid-cols-2 gap-3"><input v-model="promptForm.category" :placeholder="$t('ui.category')" class="border border-[#dfe4dc] px-3 py-2.5 text-sm" /><input v-model="promptForm.intent" :placeholder="$t('ui.intent')" class="border border-[#dfe4dc] px-3 py-2.5 text-sm" /></div><button :disabled="saving" class="w-full bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{{ $t('ui.add_to_prompt_library') }}</button></form></section></div>
  </div>
  <div v-if="showOnboarding" class="fixed inset-0 z-30 grid place-items-center bg-[#17201f]/45 px-5">
    <section class="w-full max-w-xl border border-[#e5e6e1] bg-white p-6 shadow-2xl sm:p-8">
      <div class="flex items-start justify-between gap-5"><div><p class="text-xs font-semibold uppercase tracking-[.16em] text-[#568167]">{{ $t('dashboard.welcome') }}</p><h2 class="mt-2 text-2xl font-semibold">{{ $t('dashboard.setupTitle') }}</h2></div><button :disabled="onboardingAnalyzing || onboardingSaving" class="disabled:opacity-30" @click="skipOnboarding" :title="$t('dashboard.skip')"><X class="h-5 w-5 text-[#68716f]" /></button></div>
      <div class="mt-6 flex items-center gap-2"><div v-for="step in 2" :key="step" :class="['h-1.5 flex-1', step <= onboardingStep - 1 ? 'bg-[#1f5c4d]' : 'bg-[#e5e6e1]']"></div></div>
      <p class="mt-4 text-sm text-[#68716f]">{{ $t('dashboard.step', { current: onboardingStep - 1 }) }}</p>
      <form class="mt-6 space-y-4" @submit.prevent="advanceOnboarding">
        <template v-if="onboardingStep === 2"><h3 class="text-lg font-semibold">{{ $t('dashboard.brandTitle') }}</h3><p class="text-sm text-[#68716f]">{{ $t('dashboard.brandDescription') }}</p><input v-model="onboardingForm.brandName" required :placeholder="$t('dashboard.brandTitle')" class="w-full border border-[#dfe4dc] px-4 py-3 text-sm" /><input v-model="onboardingForm.domain" required type="url" :placeholder="$t('ui.product_url_e_g_https_example_com')" class="w-full border border-[#dfe4dc] px-4 py-3 text-sm" /></template>
        <template v-else-if="onboardingAnalyzing">
          <div class="rounded-xl border border-[#dfe8d8] bg-[#f7faf4] px-6 py-8" role="status" aria-live="polite" aria-busy="true">
            <div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e5efdc]"><Globe2 class="h-7 w-7 animate-pulse text-[#1f5c4d] motion-reduce:animate-none" /></div>
            <h3 class="mt-5 text-center text-lg font-semibold">{{ $t('dashboard.analysisTitle') }}</h3>
            <p class="mt-2 break-all text-center text-sm text-[#568167]">{{ onboardingForm.domain || selectedBrand?.domain }}</p>
            <div class="analysis-track mt-6 h-2 overflow-hidden rounded-full bg-[#dfe8d8]" role="progressbar" :aria-label="$t('dashboard.analysisTitle')"><div class="analysis-bar h-full w-1/3 rounded-full bg-[#1f5c4d]"></div></div>
            <p class="mt-4 text-center text-sm leading-6 text-[#68716f]">{{ $t('dashboard.analysisDescription') }}</p>
            <div class="mt-6 space-y-3 border-t border-[#dfe8d8] pt-5 text-sm text-[#568167]"><p>{{ $t('dashboard.analysisSite') }}</p><p>{{ $t('dashboard.analysisAudience') }}</p><p>{{ $t('dashboard.analysisPrompts') }}</p></div>
          </div>
        </template>
        <template v-else-if="onboardingError && !onboardingSuggestions.length"><h3 class="text-lg font-semibold">{{ $t('dashboard.analysisFailed') }}</h3><p class="text-sm text-[#68716f]">{{ $t('dashboard.analysisRetryDescription') }}</p></template>
        <template v-else><h3 class="text-lg font-semibold">{{ $t('ui.generate_your_optimization_prompts') }}</h3><p class="text-sm text-[#68716f]">{{ $t('messages.starter', { brand: onboardingForm.brandName }) }}</p><div class="max-h-56 divide-y divide-[#edf0ea] overflow-y-auto border border-[#e5e6e1]"><label v-for="item in onboardingSuggestions" :key="item.text" class="flex cursor-pointer gap-3 p-3 text-sm"><input v-model="item.selected" type="checkbox" class="mt-0.5" /><span>{{ item.text }}<span class="mt-1 block text-xs text-[#9ba39f]">{{ item.category }} · {{ item.intent }}</span></span></label><p v-if="!onboardingSuggestions.length" class="p-5 text-center text-sm text-[#9ba39f]">{{ $t('ui.no_suggestions_yet_you_can_add_prompts_later') }}</p></div></template>
        <p v-if="onboardingError" class="text-sm text-[#b45344]">{{ onboardingError }}</p>
        <div v-if="!onboardingAnalyzing" class="flex items-center justify-between pt-2"><button type="button" @click="skipOnboarding" class="text-sm font-medium text-[#68716f]">{{ $t('dashboard.skip') }}</button><button :disabled="onboardingSaving" class="bg-[#1f5c4d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{{ $t(onboardingStep === 2 ? 'dashboard.startAnalysis' : onboardingStep === 3 ? (!onboardingSuggestions.length ? 'dashboard.retryAnalysis' : 'dashboard.finish') : 'dashboard.continue') }}</button></div>
      </form>
    </section>
  </div>
</template>

<style scoped>
.analysis-bar { animation: analysis-sweep 1.8s ease-in-out infinite; }
@keyframes analysis-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(300%); } }
.competitor-analysis-bar { animation: analysis-sweep 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .analysis-bar, .competitor-analysis-bar { animation: none; width: 100%; opacity: .6; } }
</style>
