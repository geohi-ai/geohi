<script setup lang="ts">
import { ArrowRight, Loader2 } from 'lucide-vue-next'
import geohiIcon from '~/assets/img/geohi-icon.png'

const { t } = useI18n()
const config = useRuntimeConfig()
const allowSignup = computed(() => config.public.allowSignup)
const localePath = useLocalePath()
const route = useRoute()
const mode = computed(() => allowSignup.value && route.query.mode === 'register' ? 'register' : 'login')
const auth = useAuthClient()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const otp = ref('')
const verificationPending = ref(false)
const activationCode = ref('')
const verifiedActivation = ref('')
const activationRequested = ref(false)
const inputClass = 'w-full rounded-lg border border-[#dfe4dc] px-4 py-3 text-sm outline-none focus:border-[#568167]'
const submitClass = 'w-full rounded-lg bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60'

const { data: settings, status: settingsStatus, refresh: refreshSettings } = await useAsyncData(
  'registration-settings',
  () => mode.value === 'register'
    ? $fetch('/api/auth/register/settings')
    : Promise.resolve({ activationRequired: false }),
  { watch: [mode] }
)
const activationPending = computed(() => mode.value === 'register' &&
  (settings.value?.activationRequired || activationRequested.value) && !verifiedActivation.value)

watch(mode, () => {
  error.value = ''
  activationRequested.value = false
  verifiedActivation.value = ''
  activationCode.value = ''
  verificationPending.value = false
  otp.value = ''
})

if (route.query.error === 'REGISTRATION_ACTIVATION_REQUIRED') {
  if (mode.value === 'register') activationRequested.value = true
  error.value = t(mode.value === 'register' ? 'login.activationInvalid' : 'login.googleActivationRequired')
} else if (route.query.error) {
  error.value = t('ui.unable_to_sign_in')
}

usePageSeo(() => ({ title: `${t('login.welcome')} | GeoHi`, description: t('login.welcomeHint'), indexable: false }))

function showError(cause: unknown, fallback: string) {
  const data = (cause as { data?: { data?: { code?: string }; statusMessage?: string } })?.data
  const code = data?.data?.code || (cause as { code?: string })?.code
  if (code === 'REGISTRATION_ACTIVATION_REQUIRED' && mode.value === 'register') {
    verificationPending.value = false
    verifiedActivation.value = ''
    activationRequested.value = true
    error.value = t('login.activationInvalid')
  } else if (code === 'INVALID_REGISTRATION_OTP') {
    error.value = t('login.verificationFailed')
  } else {
    error.value = data?.statusMessage || (cause as { message?: string })?.message || t(fallback)
  }
}

async function verifyActivation() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/register/activation', {
      method: 'POST',
      body: { activationCode: activationCode.value }
    })
    verifiedActivation.value = activationCode.value
  } catch (cause) {
    showError(cause, 'login.activationInvalid')
  } finally {
    loading.value = false
  }
}

async function submit() {
  loading.value = true
  error.value = ''
  try {
    if (mode.value === 'register') {
      await $fetch('/api/auth/register/request', {
        method: 'POST', body: { email: email.value, activationCode: verifiedActivation.value }
      })
      verificationPending.value = true
      return
    }
    const result = await auth.signIn.email({ email: email.value, password: password.value })
    if (result.error) throw result.error
    await navigateTo(localePath('/dashboard'))
  } catch (cause) {
    showError(cause, 'ui.unable_to_sign_in')
  } finally {
    loading.value = false
  }
}

async function verifyEmail() {
  loading.value = true
  error.value = ''
  try {
    const normalizedEmail = email.value.trim().toLowerCase()
    const registration = {
      name: normalizedEmail.split('@')[0] || normalizedEmail,
      email: normalizedEmail,
      password: password.value,
      activationCode: verifiedActivation.value,
      otp: otp.value
    }
    const result = await auth.signUp.email(registration)
    if (result.error) throw result.error
    await navigateTo(localePath('/dashboard'))
  } catch (cause) {
    showError(cause, 'login.verificationFailed')
  } finally {
    loading.value = false
  }
}

async function google() {
  loading.value = true
  error.value = ''
  try {
    const query = mode.value === 'register' ? { mode: 'register' } : {}
    const result = await auth.signIn.social({
      provider: 'google',
      callbackURL: localePath('/dashboard'),
      errorCallbackURL: localePath({ path: '/login', query }),
      additionalData: verifiedActivation.value ? { activationCode: verifiedActivation.value } : undefined
    })
    if (result.error) throw result.error
  } catch (cause) {
    showError(cause, 'ui.unable_to_sign_in')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="grain flex min-h-screen items-center justify-center px-5 py-12">
    <div class="w-full max-w-md">
      <div class="mb-8 flex items-center justify-between">
        <NuxtLinkLocale to="/" class="flex items-center gap-2 text-xl font-bold">
          <img :src="geohiIcon" alt="" class="h-8 w-8 rounded-lg object-contain" />GeoHi
        </NuxtLinkLocale>
        <LanguageSwitcher />
      </div>
      <section class="rounded-2xl border border-[#e5e6e1] bg-white p-7 shadow-xl shadow-[#1f5c4d]/5 sm:p-9">
        <h1 class="text-3xl font-semibold">{{ verificationPending ? t('login.verifyTitle') : activationPending ? t('login.activationTitle') : mode === 'login' ? t('login.welcome') : t('login.create') }}</h1>
        <p class="mt-2 text-sm text-[#68716f]">{{ verificationPending ? t('login.verificationHint') : activationPending ? t('login.activationHint') : mode === 'login' ? t('login.welcomeHint') : t('login.createHint') }}</p>

        <template v-if="mode === 'register' && settingsStatus !== 'success'">
          <p v-if="settingsStatus === 'error'" role="alert" class="mt-6 text-sm text-[#b45344]">
            {{ t('login.activationLoadFailed') }}
            <button type="button" class="ml-1 font-semibold underline" @click="refreshSettings()">{{ t('ui.retry') }}</button>
          </p>
          <p v-else role="status" class="mt-6 text-sm text-[#68716f]">{{ t('login.wait') }}</p>
        </template>
        <form v-else-if="activationPending" class="mt-6 space-y-4" @submit.prevent="verifyActivation">
          <label class="block space-y-1 text-sm">
            <span class="font-medium">{{ t('login.activationCode') }}</span>
            <input v-model.trim="activationCode" required maxlength="64" autocapitalize="characters" spellcheck="false" :class="inputClass" :disabled="loading" />
          </label>
          <p v-if="error" role="alert" class="text-xs text-[#b45344]">{{ error }}</p>
          <button :disabled="loading" :class="submitClass">{{ loading ? t('login.wait') : t('login.activationContinue') }}</button>
        </form>
        <form v-else-if="verificationPending" class="mt-6 space-y-4" @submit.prevent="verifyEmail">
          <input v-model="otp" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" :aria-label="t('login.verificationCode')" :placeholder="t('login.verificationCode')" :class="[inputClass, 'tracking-[0.35em]']" />
          <p v-if="error" role="alert" class="text-xs text-[#b45344]">{{ error }}</p>
          <button :disabled="loading" :class="submitClass">{{ loading ? t('login.wait') : t('login.verify') }}</button>
        </form>
        <template v-else>
          <button type="button" :disabled="loading" class="mt-7 flex w-full items-center justify-center gap-3 rounded-lg border border-[#dfe4dc] px-4 py-3 text-sm font-semibold hover:bg-[#f7f8f5] disabled:opacity-60" @click="google">
            <span class="text-base font-bold">G</span> {{ t('login.google') }}
          </button>
          <div class="my-6 flex items-center gap-3 text-xs text-[#9ba39f]"><span class="h-px flex-1 bg-[#edf0ea]" />{{ t('login.or') }}<span class="h-px flex-1 bg-[#edf0ea]" /></div>
          <form class="space-y-4" @submit.prevent="submit">
            <input v-model.trim="email" type="email" required :aria-label="t('login.email')" :placeholder="t('login.email')" :class="inputClass" />
            <input v-model="password" type="password" required minlength="8" :aria-label="t('login.password')" :placeholder="t('login.password')" :class="inputClass" />
            <p v-if="error" role="alert" class="text-xs text-[#b45344]">{{ error }}</p>
            <button :disabled="loading" :class="submitClass">
              {{ loading ? t('login.wait') : mode === 'login' ? t('login.submit') : t('login.registerSubmit') }}
              <Loader2 v-if="loading" class="ml-1 inline h-4 w-4 animate-spin" /><ArrowRight v-else class="ml-1 inline h-4 w-4" />
            </button>
          </form>
        </template>

        <p v-if="!verificationPending && allowSignup" class="mt-6 text-center text-sm text-[#68716f]">
          {{ mode === 'login' ? t('login.noAccount') : t('login.hasAccount') }}
          <NuxtLinkLocale :to="{ path: '/login', query: mode === 'login' ? { mode: 'register' } : {} }" class="font-semibold text-[#1f5c4d]" @click="error = ''">
            {{ mode === 'login' ? t('login.createOne') : t('login.signInLink') }}
          </NuxtLinkLocale>
        </p>
      </section>
      <p class="mt-6 flex flex-wrap justify-center gap-x-1 text-center text-xs text-[#9ba39f]">
        {{ t('login.termsPrefix') }} <NuxtLinkLocale to="/terms" class="underline underline-offset-2">{{ t('login.termsOfService') }}</NuxtLinkLocale>
        {{ t('login.termsAnd') }} <NuxtLinkLocale to="/privacy" class="underline underline-offset-2">{{ t('login.privacyPolicy') }}</NuxtLinkLocale>{{ t('login.termsSuffix') }}
      </p>
    </div>
  </main>
</template>
