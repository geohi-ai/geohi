<script setup lang="ts">
import { ArrowRight, Check, Play, Sparkles } from 'lucide-vue-next'
const home = useTranslatedMessages('home')
const { t } = useI18n()
const config = useRuntimeConfig()
const route = useRoute()
const localeHead = useLocaleHead()
const chartHeights = [30, 42, 38, 56, 52, 66, 61, 74, 69, 83, 79, 94]
const sampleMetricValues = ['+24', '186', '420']
usePageSeo(() => ({
  title: t('seo.homeTitle'),
  description: t('home.description'),
  keywords: t('seo.homeKeywords'),
  author: t('editorial.author'),
  datePublished: '2026-10-27',
  dateModified: '2026-12-02'
}))
useHead(() => {
  const canonicalUrl = localeHead.value.link.find((link) => 'rel' in link && link.rel === 'canonical')?.href || `${String(config.public.siteUrl).replace(/\/$/, '')}${route.path}`
  return {
    script: [{
      key: 'geohi-software-jsonld',
      type: 'application/ld+json',
      children: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': `${config.public.siteUrl}/#software`,
        name: 'GeoHi',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: canonicalUrl,
        description: t('home.description'),
        keywords: t('seo.homeKeywords'),
        author: { '@id': `${config.public.siteUrl}/#editorial-team` },
        datePublished: '2026-10-27',
        dateModified: '2026-12-02',
        featureList: [...home.value.steps, ...home.value.capabilities].map((item: { title: string; description?: string }) => `${item.title}: ${item.description || ''}`),
        publisher: { '@id': `${config.public.siteUrl}/#organization` }
      })
    }]
  }
})
</script>

<template>
  <main class="min-h-screen overflow-x-hidden bg-[#f8f7f4]">
    <HeaderMenu />
    <div class="h-[72px]" aria-hidden="true" />

    <section class="relative isolate overflow-hidden px-6 pb-20 pt-12 sm:pb-24 sm:pt-16 lg:px-10 lg:pb-28 lg:pt-20">
      <div class="pointer-events-none absolute -right-36 top-4 -z-10 h-[520px] w-[520px] rounded-full bg-[#dce9d2]/55 blur-3xl" />
      <div class="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.02fr_.98fr] lg:gap-16">
        <div>
          <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-[#b6c2b5] bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#1f5c4d]">
            <Sparkles class="h-3.5 w-3.5" /> {{ $t('home.eyebrow') }}
          </div>
          <h1 class="max-w-2xl text-5xl font-semibold leading-[1.03] sm:text-6xl lg:text-[72px]">
            {{ $t('home.headline') }}<br /><span class="text-[#1f5c4d]">{{ $t('home.headlineAccent') }}</span>
          </h1>
          <p class="mt-7 max-w-xl text-lg leading-relaxed text-[#68716f]">{{ $t('home.description') }}</p>
          <div class="mt-9 flex flex-wrap items-center gap-x-5 gap-y-4">
            <NuxtLinkLocale :to="{ path: '/login', query: { mode: 'register' } }" class="inline-flex items-center rounded-full bg-[#1f5c4d] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#1f5c4d]/15 transition hover:-translate-y-0.5 hover:bg-[#17483c]">
              {{ $t('home.scoreCta') }} <ArrowRight class="ml-2 h-4 w-4" />
            </NuxtLinkLocale>
            <a href="#how" class="inline-flex items-center gap-2 px-1 py-2 text-sm font-semibold text-[#33443d] transition hover:text-[#1f5c4d]">
              <span class="grid h-9 w-9 place-items-center rounded-full border border-[#cdd3cc] bg-white/70"><Play class="h-3.5 w-3.5 fill-current" /></span>
              {{ $t('home.howCta') }}
            </a>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-2xl lg:ml-auto">
          <div class="absolute -inset-5 rounded-[36px] bg-[#c7f36b]/20 blur-2xl" aria-hidden="true" />
          <div class="relative rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-[0_28px_80px_-35px_rgba(31,92,77,.32)] sm:rounded-3xl sm:p-7">
            <div class="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf0ea] pb-5">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[.14em] text-[#568167]">{{ $t('home.previewLabel') }}</p>
                <div class="mt-2 flex items-center gap-2 text-sm font-semibold text-[#17201f]"><span class="h-2 w-2 rounded-full bg-[#7eaa55]" /> {{ $t('home.score') }}</div>
              </div>
              <span class="rounded-full border border-[#e5e6e1] bg-[#fafbf9] px-3 py-1.5 text-[10px] font-medium text-[#78817c]">{{ $t('home.sampleData') }}</span>
            </div>

            <div class="flex items-end justify-between gap-4 pt-5">
              <div>
                <div class="text-5xl font-semibold tracking-tight text-[#17201f]">78<span class="ml-1 text-xl font-medium text-[#aab2ae]">/100</span></div>
                <p class="mt-1 text-xs text-[#8b9290]">{{ $t('home.previewCaption') }}</p>
              </div>
              <div class="shrink-0 text-right">
                <div class="inline-flex items-center gap-1 rounded-full bg-[#e8f6d4] px-2.5 py-1.5 text-xs font-semibold text-[#356b42]"><Check class="h-3.5 w-3.5" /> {{ $t('home.monthlyChange') }}</div>
                <p class="mt-1.5 text-[10px] text-[#9ba39f]">{{ $t('home.sampleData') }}</p>
              </div>
            </div>

            <div class="chart-grid mt-6 flex h-36 items-end gap-2 rounded-xl px-3 pb-3 pt-2 sm:h-44 sm:gap-2.5">
              <div v-for="(height, index) in chartHeights" :key="index" class="flex-1 rounded-t-sm bg-[#76ab60] transition-opacity" :style="{ height: `${height}%`, opacity: .42 + index / 30 }" />
            </div>

            <div class="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              <div v-for="(label, index) in home.metrics" :key="label" class="min-w-0 rounded-xl bg-[#f5f7f2] p-3 sm:p-3.5">
                <div class="truncate text-[10px] font-medium uppercase tracking-wider text-[#8b9290]">{{ label }}</div>
                <div class="mt-1 text-lg font-semibold text-[#17201f] sm:text-xl">{{ sampleMetricValues[index] }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="how" class="border-y border-[#e5e6e1] bg-white px-6 py-20 sm:py-24 lg:px-10">
      <div class="mx-auto max-w-7xl">
        <div class="max-w-2xl">
          <p class="text-xs font-semibold uppercase tracking-[.18em] text-[#568167]">{{ $t('home.signal') }}</p>
          <h2 class="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">{{ $t('home.sectionTitle') }}</h2>
          <p class="mt-5 max-w-xl leading-relaxed text-[#68716f]">{{ $t('home.sectionDescription') }}</p>
        </div>
        <div class="mt-12 grid gap-4 md:mt-14 md:grid-cols-3 md:gap-5">
          <article v-for="(step, index) in home.steps" :key="step.title" class="rounded-2xl border border-[#e5e6e1] bg-[#fafbf9] p-6 transition hover:-translate-y-1 hover:border-[#b6c2b5] hover:bg-white hover:shadow-lg hover:shadow-[#1f5c4d]/5 sm:p-7">
            <div class="grid h-10 w-10 place-items-center rounded-xl bg-[#e8f1e3] text-sm font-bold text-[#1f5c4d]">0{{ index + 1 }}</div>
            <h3 class="mt-6 text-xl font-semibold">{{ step.title }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-[#68716f]">{{ step.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="deployment" class="px-6 py-20 sm:py-24 lg:px-10">
      <div class="mx-auto max-w-7xl">
        <div class="max-w-3xl">
          <p class="text-xs font-semibold uppercase tracking-[.18em] text-[#568167]">{{ $t('home.signal') }}</p>
          <h2 class="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">{{ $t('home.capabilitiesTitle') }}</h2>
          <p class="mt-5 leading-relaxed text-[#68716f]">{{ $t('home.capabilitiesLead') }}</p>
        </div>
        <div class="mt-10 overflow-x-auto rounded-2xl border border-[#dfe4dc] bg-white shadow-sm shadow-[#1f5c4d]/5">
          <table class="w-full min-w-[620px] border-collapse text-left">
            <caption class="sr-only">{{ $t('home.capabilitiesTitle') }}</caption>
            <thead class="bg-[#f5f7f2] text-xs uppercase tracking-wider text-[#68716f]">
              <tr><th v-for="heading in home.capabilitiesTableHeaders" :key="heading" scope="col" class="px-5 py-4 font-semibold sm:px-6">{{ heading }}</th></tr>
            </thead>
            <tbody class="divide-y divide-[#edf0ea]">
              <tr v-for="item in home.capabilities" :key="item.title" class="align-top">
                <th scope="row" class="w-[32%] px-5 py-5 text-sm font-semibold leading-relaxed text-[#17201f] sm:px-6">{{ item.title }}</th>
                <td class="px-5 py-5 text-sm leading-relaxed text-[#68716f] sm:px-6">{{ item.description }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-7 max-w-4xl text-xs leading-relaxed text-[#78817c]">
          {{ $t('home.capabilitiesResearch') }}
          <a href="https://arxiv.org/abs/2311.09735" target="_blank" rel="noopener noreferrer" class="ml-1 font-medium text-[#1f5c4d] underline underline-offset-2">{{ $t('home.capabilitiesResearchSource') }}</a>
        </p>
      </div>
    </section>

    <section class="px-6 py-16 sm:py-20 lg:px-10">
      <div class="mx-auto flex max-w-7xl flex-col gap-8 overflow-hidden rounded-3xl bg-[#1f5c4d] px-7 py-10 text-white shadow-xl shadow-[#1f5c4d]/10 sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between lg:px-14 lg:py-14">
        <div class="max-w-2xl">
          <p class="text-xs font-semibold uppercase tracking-[.18em] text-[#c7f36b]">{{ $t('home.bottomEyebrow') }}</p>
          <h2 class="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{{ $t('home.bottomTitle') }}</h2>
          <p class="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">{{ $t('home.bottomDescription') }}</p>
        </div>
        <NuxtLinkLocale :to="{ path: '/login', query: { mode: 'register' } }" class="inline-flex shrink-0 items-center justify-center rounded-full bg-[#c7f36b] px-6 py-3.5 text-sm font-bold text-[#1f5c4d] transition hover:-translate-y-0.5 hover:bg-[#d5ff84]">
          {{ $t('home.bottomCta') }} <ArrowRight class="ml-2 h-4 w-4" />
        </NuxtLinkLocale>
      </div>
    </section>

    <div class="mx-auto max-w-7xl px-6 pb-8 lg:px-10">
      <EditorialByline published="2026-10-27" modified="2026-12-02" />
    </div>
    <SiteFooter />
  </main>
</template>
