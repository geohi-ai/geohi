<script setup lang="ts">
import { Plus } from 'lucide-vue-next'

const { t } = useI18n()
const emit = defineEmits<{ created: [] }>()
const form = reactive({ name: '', domain: '', description: '' })
const saving = ref(false)
const error = ref('')
const success = ref('')

async function createBrand() {
  if (saving.value || !form.name.trim() || !form.domain.trim()) return
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    const created = await $fetch<{ name: string }>('/api/brands', {
      method: 'POST', body: { ...form }
    })
    Object.assign(form, { name: '', domain: '', description: '' })
    success.value = t('messages.createdBrand', { name: created.name })
    emit('created')
  } catch (e: any) {
    error.value = e?.data?.statusMessage || e?.message || t('ui.unable_to_create_brand')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="mt-8 max-w-2xl border-b border-[#e5e6e1] pb-8">
    <h2 class="mb-4 text-lg font-semibold">{{ $t('ui.add_brand') }}</h2>
    <form class="space-y-3" @submit.prevent="createBrand">
      <label class="block text-sm">
        <span class="mb-1.5 block font-medium">{{ $t('ui.brand_name') }}</span>
        <input v-model="form.name" required :disabled="saving" class="w-full border border-[#dfe4dc] bg-white px-3 py-2.5" />
      </label>
      <label class="block text-sm">
        <span class="mb-1.5 block font-medium">{{ $t('ui.domain') }}</span>
        <input v-model="form.domain" required placeholder="example.com" class="w-full border border-[#dfe4dc] bg-white px-3 py-2.5" />
      </label>
      <label class="block text-sm">
        <span class="mb-1.5 block font-medium">{{ $t('ui.description_optional') }}</span>
        <textarea v-model="form.description" rows="2" class="block w-full border border-[#dfe4dc] bg-white px-3 py-2.5" />
      </label>
      <button :disabled="saving || !form.name.trim() || !form.domain.trim()" class="inline-flex items-center justify-center gap-1.5 bg-[#1f5c4d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
        <Plus class="h-4 w-4" />{{ saving ? t('ui.adding') : t('ui.add_brand') }}
      </button>
      <p v-if="error" role="alert" class="text-sm text-[#b45344]">{{ error }}</p>
      <p v-if="success" role="status" class="text-sm text-[#356b42]">{{ success }}</p>
    </form>
  </section>
</template>
