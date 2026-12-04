<script setup lang="ts">
import { KeyRound, Plus } from 'lucide-vue-next'
import { activationCodeBatchLimit, activationCodeUsageFilters, isActivationCodeBatchCount, type ActivationCodeUsage } from '~/shared/utils/activation-codes'

const { t } = useI18n()
const usage = ref<ActivationCodeUsage>('all')
const requestedPage = ref(1)
const data = ref<Awaited<ReturnType<typeof fetchCodes>>>()
const loading = ref(true)
const loadFailed = ref(false)

type ActivationCode = NonNullable<typeof data.value>['codes'][number]
const count = ref<number | string>(1)
const busy = ref(false)
const message = ref('')
const error = ref('')
const editingId = ref('')
const form = reactive({ code: '', description: '', enabled: true })
const inputClass = 'w-full rounded-lg border border-[#dfe4dc] px-3 py-2 text-sm'
const buttonClass = 'rounded-lg border border-[#dfe4dc] px-3 py-2 text-sm font-semibold text-[#1f5c4d] hover:bg-[#f5f7f2] disabled:opacity-50'

async function perform(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  error.value = ''
  try {
    await action()
  } catch (cause) {
    const code = (cause as { data?: { data?: { code?: string } } })?.data?.data?.code
    error.value = t(code === 'ACTIVATION_CODE_EXISTS' ? 'activationCodes.duplicate'
      : code === 'INVALID_ACTIVATION_CODE_DETAILS' ? 'activationCodes.codeHint' : 'activationCodes.failed')
  } finally {
    busy.value = false
  }
}

function fetchCodes() {
  return $fetch('/api/admin/activation-codes', { query: { page: requestedPage.value, usage: usage.value } })
}

function generateCodes() {
  const requestedCount = count.value
  if (!isActivationCodeBatchCount(requestedCount)) return
  return perform(async () => {
    const { codes } = await $fetch('/api/admin/activation-codes/batch', {
      method: 'POST', body: { count: requestedCount }
    })
    if (usage.value === 'used') usage.value = 'unused'
    await loadPage(1)
    message.value = t('activationCodes.generated', { count: codes.length })
  })
}

async function loadPage(page: number) {
  requestedPage.value = page
  editingId.value = ''
  loading.value = true
  loadFailed.value = false
  try {
    data.value = await fetchCodes()
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

function changeUsage(event: Event) {
  usage.value = (event.target as HTMLSelectElement).value as ActivationCodeUsage
  return loadPage(1)
}

function startEditing(item: ActivationCode) {
  editingId.value = item.id
  Object.assign(form, { code: item.code, description: item.description, enabled: item.enabled })
  message.value = ''
  error.value = ''
}

function saveCode() {
  const current = data.value
  if (!current || !editingId.value) return
  const id = editingId.value
  return perform(async () => {
    await $fetch(`/api/admin/activation-codes/${encodeURIComponent(id)}`, {
      method: 'PATCH', body: { ...form }
    })
    await loadPage(current.page)
    message.value = t('activationCodes.saved')
  })
}

async function copyCode(code: string) {
  await perform(async () => {
    await navigator.clipboard.writeText(code)
    message.value = t('activationCodes.copied')
  })
}

onMounted(() => loadPage(1))
</script>

<template>
  <section class="mt-8 space-y-4 border border-[#e5e6e1] bg-white p-5" aria-labelledby="activation-code-heading">
    <div class="flex items-start gap-3">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#edf4e8] text-[#1f5c4d]">
        <KeyRound class="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <h2 id="activation-code-heading" class="text-lg font-semibold">{{ t('activationCodes.title') }}</h2>
        <p class="mt-1 text-sm text-[#68716f]">{{ t('activationCodes.description') }}</p>
      </div>
    </div>

    <p v-if="loadFailed" role="alert" class="text-sm text-[#b45344]">
      {{ t('activationCodes.failed') }}
      <button type="button" class="ml-1 font-semibold underline" @click="loadPage(requestedPage)">{{ t('ui.retry') }}</button>
    </p>
    <p v-else-if="loading" role="status" class="text-sm text-[#68716f]">{{ t('activationCodes.loading') }}</p>
    <p v-if="error" role="alert" class="text-sm text-[#b45344]">{{ error }}</p>
    <p v-if="message" role="status" class="text-sm text-[#356b42]">{{ message }}</p>

    <template v-if="data && !loadFailed">
      <form class="flex flex-wrap items-end gap-3 rounded-lg bg-[#f5f7f2] p-4" @submit.prevent="generateCodes">
        <label class="block space-y-1 text-sm">
          <span class="block font-medium">{{ t('activationCodes.quantity') }}</span>
          <input v-model.number="count" type="number" required min="1" :max="activationCodeBatchLimit" step="1" :disabled="busy || loading" :class="inputClass" />
        </label>
        <button type="submit" :disabled="busy || loading || !isActivationCodeBatchCount(count)" class="inline-flex items-center gap-2 rounded-lg bg-[#1f5c4d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          <Plus class="h-4 w-4" aria-hidden="true" />{{ t('activationCodes.generate') }}
        </button>
        <p class="w-full text-xs text-[#68716f]">{{ t('activationCodes.quantityHint', { limit: activationCodeBatchLimit }) }}</p>
      </form>

      <section class="space-y-4 border-t border-[#edf0ea] pt-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-semibold">{{ t('activationCodes.list') }}</h3>
            <p class="mt-1 text-sm text-[#68716f]">{{ t('activationCodes.total', { count: data.total }) }}</p>
          </div>
          <label class="flex items-center gap-2 text-sm">
            <span class="shrink-0 font-medium">{{ t('activationCodes.usage') }}</span>
            <select :value="usage" :disabled="busy || loading" :class="inputClass" @change="changeUsage">
              <option v-for="filter in activationCodeUsageFilters" :key="filter" :value="filter">{{ t(`activationCodes.${filter}`) }}</option>
            </select>
          </label>
        </div>
        <p v-if="!loading && !data.codes.length" class="text-sm text-[#68716f]">{{ t(usage === 'all' ? 'activationCodes.empty' : 'activationCodes.noMatches') }}</p>
        <ul v-else-if="!loading" class="divide-y divide-[#edf0ea] border-t border-[#edf0ea]">
          <li v-for="item in data.codes" :key="item.id" class="py-3">
            <form v-if="editingId === item.id" class="space-y-3" @submit.prevent="saveCode">
              <label class="block space-y-1 text-sm">
                <span class="font-medium">{{ t('activationCodes.code') }}</span>
                <input v-model.trim="form.code" required minlength="8" maxlength="64" pattern="[A-Za-z0-9\-]{8,64}" :title="t('activationCodes.codeHint')" :class="inputClass" :disabled="busy" />
              </label>
              <label class="block space-y-1 text-sm">
                <span class="font-medium">{{ t('activationCodes.note') }}</span>
                <input v-model.trim="form.description" maxlength="200" :class="inputClass" :disabled="busy" />
              </label>
              <label class="flex items-center gap-2 text-sm">
                <input v-model="form.enabled" type="checkbox" class="accent-[#1f5c4d]" :disabled="busy" />
                {{ t('activationCodes.enabled') }}
              </label>
              <div class="flex gap-2">
                <button type="submit" :class="buttonClass" :disabled="busy">{{ t('activationCodes.save') }}</button>
                <button type="button" :class="buttonClass" :disabled="busy" @click="editingId = ''">{{ t('activationCodes.cancel') }}</button>
              </div>
            </form>
            <div v-else class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <code class="break-all text-sm font-semibold">{{ item.code }}</code>
                <span class="ml-2 text-xs text-[#68716f]">{{ t(item.enabled ? 'activationCodes.enabled' : 'activationCodes.disabled') }}</span>
                <span :class="['ml-2 rounded px-2 py-1 text-xs', item.firstUsedAt ? 'bg-[#edf4e8] text-[#1f5c4d]' : 'bg-[#f5f7f2] text-[#68716f]']">
                  {{ t(item.firstUsedAt ? 'activationCodes.used' : 'activationCodes.unused') }}
                </span>
                <p v-if="item.description" class="mt-1 break-words text-sm text-[#68716f]">{{ item.description }}</p>
              </div>
              <div class="flex gap-2">
                <button type="button" :class="buttonClass" :disabled="busy" @click="copyCode(item.code)">{{ t('activationCodes.copy') }}</button>
                <button type="button" :class="buttonClass" :disabled="busy" @click="startEditing(item)">{{ t('activationCodes.edit') }}</button>
              </div>
            </div>
          </li>
        </ul>
        <nav v-if="data.pageCount > 1" class="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0ea] pt-4 text-sm" :aria-label="t('activationCodes.list')">
          <button type="button" :class="buttonClass" :disabled="busy || loading || data.page <= 1" @click="loadPage(data.page - 1)">{{ t('ui.previous_page') }}</button>
          <span class="text-[#68716f]">{{ data.page }} / {{ data.pageCount }}</span>
          <button type="button" :class="buttonClass" :disabled="busy || loading || data.page >= data.pageCount" @click="loadPage(data.page + 1)">{{ t('ui.next_page') }}</button>
        </nav>
      </section>
    </template>
  </section>
</template>
