<script setup lang="ts">
import { Check, ArrowRight } from 'lucide-vue-next'

const { t } = useI18n()
usePageSeo(() => ({
  title: t('seo.pricingTitle'),
  description: t('pricing.description'),
  keywords: t('seo.pricingKeywords'),
  author: t('editorial.author'),
  datePublished: '2026-09-08',
  dateModified: '2026-12-02'
}))

const plans = [
  { name: 'Starter', monthly: 49, annual: 39 },
  { name: 'Growth', monthly: 149, annual: 119, popular: true },
  { name: 'Scale', monthly: 399, annual: 319 }
]
const billing = ref<'monthly' | 'annual'>('monthly')
const billingOptions = [
  { key: 'monthly', label: 'Monthly', hint: 'Flexible' },
  { key: 'annual', label: 'Annual', hint: 'Save 20%' }
]
const displayPrice = (plan: typeof plans[number]) => billing.value === 'annual' ? plan.annual : plan.monthly
const pricingText = useTranslatedMessages('pricing')
</script>

<template>
  <main class="min-h-screen bg-[#f8f7f4] text-[#17201f]">
    <HeaderMenu />
    <div class="h-[72px]" aria-hidden="true" />
    <section class="mx-auto max-w-7xl px-6 pb-14 pt-20 text-center lg:px-10 lg:pt-28">
      <p class="text-xs font-semibold uppercase tracking-[.2em] text-[#568167]">{{ $t('pricing.eyebrow') }}</p>
      <h1 class="mx-auto mt-4 max-w-3xl text-5xl font-semibold leading-tight sm:text-6xl">{{ $t('pricing.title') }}</h1>
      <p class="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#68716f]">{{ $t('pricing.description') }}</p>
      <EditorialByline published="2026-09-08" modified="2026-12-02" />
      <div class="mt-8 inline-flex rounded-xl border border-[#dfe4dc] bg-white p-1 shadow-sm" role="tablist" :aria-label="$t('pricing.billingPeriod')">
        <button v-for="option in billingOptions" :key="option.key" type="button" role="tab" :aria-selected="billing === option.key" :class="['rounded-lg px-4 py-2 text-left text-xs transition sm:px-6', billing === option.key ? 'bg-[#1f5c4d] text-white' : 'text-[#68716f] hover:bg-[#f5f7f2]']" @click="billing = option.key as typeof billing">
          <span class="block font-semibold">{{ $t(option.key === 'monthly' ? 'pricing.monthly' : 'pricing.annual') }}</span><span :class="billing === option.key ? 'text-[#d7e9d5]' : 'text-[#9ba39f]'">{{ $t(option.key === 'monthly' ? 'pricing.flexible' : 'pricing.save20') }}</span>
        </button>
      </div>
      <p class="mt-3 text-xs text-[#8b9290]">{{ $t(billing === 'annual' ? 'pricing.annualNote' : 'pricing.trialNote') }}</p>
    </section>
    <section class="mx-auto grid max-w-7xl gap-5 px-6 pb-24 md:grid-cols-2 xl:grid-cols-5 lg:px-10">
      <article class="relative flex flex-col rounded-2xl border border-[#b6c2b5] bg-[#edf4e8] p-7 xl:col-span-1">
        <div class="rounded-full bg-[#c7f36b] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1f5c4d]">{{ $t('pricing.startHere') }}</div>
        <h2 class="mt-5 text-2xl font-semibold">{{ $t('pricing.freeExperience') }}</h2><p class="mt-3 min-h-12 text-sm leading-relaxed text-[#68716f]">{{ $t('pricing.freeDescription') }}</p>
        <div class="mt-7 flex items-end gap-1"><span class="text-5xl font-semibold">{{ $t('pricing.free') }}</span></div>
        <NuxtLinkLocale :to="{ path: '/login', query: { mode: 'register' } }" class="mt-7 flex items-center justify-center rounded-lg bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white">{{ $t('pricing.startFree') }} <ArrowRight class="ml-2 h-4 w-4" /></NuxtLinkLocale>
        <ul class="mt-8 space-y-3 border-t border-[#d7e5d1] pt-7 text-sm"><li v-for="feature in pricingText.freeFeatures" :key="feature" class="flex items-start gap-2"><Check class="mt-0.5 h-4 w-4 shrink-0 text-[#568167]" />{{ feature }}</li></ul>
      </article>
      <article v-for="plan in plans" :key="plan.name" :class="['relative flex flex-col rounded-2xl border bg-white p-7', plan.popular ? 'border-[#1f5c4d] shadow-xl shadow-[#1f5c4d]/10' : 'border-[#e5e6e1]']">
        <div v-if="plan.popular" class="absolute -top-3 left-6 rounded-full bg-[#c7f36b] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1f5c4d]">{{ $t('pricing.mostPopular') }}</div>
        <h2 class="text-2xl font-semibold">{{ plan.name }}</h2><p class="mt-3 min-h-12 text-sm leading-relaxed text-[#68716f]">{{ pricingText.plans[plans.indexOf(plan)].description }}</p>
        <div class="mt-7 flex items-end gap-1"><span class="text-5xl font-semibold">${{ displayPrice(plan) }}</span><span class="pb-1 text-sm text-[#8b9290]">{{ $t('pricing.perMonth') }}</span></div>
        <NuxtLinkLocale to="/contact" class="mt-7 flex items-center justify-center rounded-lg bg-[#1f5c4d] px-4 py-3 text-sm font-semibold text-white">{{ $t('pricing.choose', { plan: plan.name }) }} <ArrowRight class="ml-2 h-4 w-4" /></NuxtLinkLocale>
        <ul class="mt-8 space-y-3 border-t border-[#edf0ea] pt-7 text-sm"><li v-for="feature in pricingText.plans[plans.indexOf(plan)][billing === 'annual' ? 'annualFeatures' : 'features']" :key="feature" class="flex items-start gap-2"><Check class="mt-0.5 h-4 w-4 shrink-0 text-[#568167]" />{{ feature }}</li></ul>
      </article>
      <article class="relative flex flex-col rounded-2xl bg-[#1f5c4d] p-7 text-white xl:col-span-1"><div class="rounded-full bg-[#c7f36b] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1f5c4d]">{{ $t('pricing.enterprise') }}</div><h2 class="mt-5 text-2xl font-semibold">{{ $t('pricing.custom') }}</h2><p class="mt-3 min-h-12 text-sm leading-relaxed text-[#d7e9d5]">{{ pricingText.enterpriseDescription }}</p><div class="mt-7 text-4xl font-semibold">{{ $t('pricing.letsTalk') }}</div><NuxtLinkLocale to="/contact" class="mt-7 flex items-center justify-center rounded-lg bg-[#c7f36b] px-4 py-3 text-sm font-semibold text-[#1f5c4d]">{{ $t('pricing.talkToTeam') }} <ArrowRight class="ml-2 h-4 w-4" /></NuxtLinkLocale><ul class="mt-8 space-y-3 border-t border-[#477c6a] pt-7 text-sm text-[#d7e9d5]"><li v-for="feature in pricingText.enterpriseFeatures" :key="feature" class="flex items-start gap-2"><Check class="mt-0.5 h-4 w-4 shrink-0 text-[#c7f36b]" />{{ feature }}</li></ul></article>
    </section>
    <section class="border-y border-[#e5e6e1] bg-white px-6 py-16 lg:px-10"><div class="mx-auto flex max-w-3xl flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 class="text-3xl font-semibold">{{ $t('pricing.questions') }}</h2><p class="mt-2 text-sm text-[#68716f]">{{ $t('pricing.faqDescription') }}</p></div><NuxtLinkLocale to="/faq" class="inline-flex items-center rounded-lg border border-[#b6c2b5] px-4 py-2.5 text-sm font-semibold text-[#1f5c4d]">{{ $t('pricing.readFaq') }} <ArrowRight class="ml-2 h-4 w-4" /></NuxtLinkLocale></div></section>
    <SiteFooter />
  </main>
</template>
