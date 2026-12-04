<script setup lang="ts">
const { t } = useI18n()
const activationRequired = ref<boolean>()
const busy = ref(true)
const failed = ref(false)

async function loadSettings() {
  busy.value = true
  failed.value = false
  try {
    const settings = await $fetch('/api/admin/activation-codes/settings')
    activationRequired.value = settings.activationRequired
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}

async function toggleRequirement() {
  if (busy.value || activationRequired.value === undefined) return
  busy.value = true
  failed.value = false
  try {
    const settings = await $fetch('/api/admin/activation-codes/settings', {
      method: 'PATCH', body: { activationRequired: !activationRequired.value }
    })
    activationRequired.value = settings.activationRequired
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <section class="mt-8 space-y-3 border border-[#e5e6e1] bg-white p-5">
    <h2 class="text-lg font-semibold">{{ t('activationCodes.registrationSettings') }}</h2>
    <div v-if="activationRequired !== undefined" class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f5f7f2] p-3 text-sm">
      <label class="flex items-center gap-2 font-medium">
        <input type="checkbox" role="switch" :checked="activationRequired" :disabled="busy" class="accent-[#1f5c4d]" @click.prevent="toggleRequirement" />
        {{ t('activationCodes.require') }}
      </label>
      <span class="text-[#68716f]" role="status">{{ t(activationRequired ? 'activationCodes.enabled' : 'activationCodes.disabled') }}</span>
    </div>
    <p v-if="failed" role="alert" class="text-sm text-[#b45344]">
      {{ t('activationCodes.settingsFailed') }}
      <button v-if="activationRequired === undefined" type="button" class="ml-1 font-semibold underline" @click="loadSettings">{{ t('ui.retry') }}</button>
    </p>
    <p v-else-if="busy && activationRequired === undefined" role="status" class="text-sm text-[#68716f]">{{ t('login.wait') }}</p>
  </section>
</template>
