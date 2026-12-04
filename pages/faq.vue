<script setup lang="ts">
import { ArrowRight, ChevronDown } from 'lucide-vue-next'

const { t } = useI18n()
const config = useRuntimeConfig()
const route = useRoute()
const localeHead = useLocaleHead()
const sections = useTranslatedMessages('faq.sections')

usePageSeo(() => ({
  title: t('seo.faqTitle'),
  description: t('faq.description'),
  keywords: t('seo.faqKeywords'),
  author: t('editorial.author'),
  datePublished: '2026-09-08',
  dateModified: '2026-12-02'
}))

useHead(() => {
  const canonicalUrl = localeHead.value.link.find((link) => 'rel' in link && link.rel === 'canonical')?.href || `${String(config.public.siteUrl).replace(/\/$/, '')}${route.path}`
  return {
    script: [{ type: 'application/ld+json', children: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${canonicalUrl}#faq`, url: canonicalUrl, datePublished: '2026-09-08', dateModified: '2026-12-02', author: { '@id': `${config.public.siteUrl}/#editorial-team` }, publisher: { '@id': `${config.public.siteUrl}/#organization` }, mainEntity: sections.value.flatMap((section: any) => section.items).map((item: any) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) }) }]
  }
})
</script>

<template>
  <main class="min-h-screen bg-[#f8f7f4] text-[#17201f]">
    <HeaderMenu />
    <div class="h-[72px]" aria-hidden="true" />
    <section class="mx-auto max-w-4xl px-6 pb-14 pt-20 lg:pt-28">
      <p class="text-xs font-semibold uppercase tracking-[.2em] text-[#568167]">{{ $t('faq.eyebrow') }}</p>
      <h1 class="mt-4 text-5xl font-semibold leading-tight sm:text-6xl">{{ $t('faq.title') }}</h1>
      <p class="mt-6 max-w-2xl text-lg leading-relaxed text-[#68716f]">{{ $t('faq.description') }}</p>
      <EditorialByline published="2026-09-08" modified="2026-12-02" />
    </section>
    <section class="mx-auto max-w-4xl space-y-12 px-6 pb-24">
      <section v-for="section in sections" :key="section.title">
        <h2 class="text-2xl font-semibold">{{ section.title }}</h2>
        <div class="mt-5 divide-y divide-[#e5e6e1] border-y border-[#e5e6e1] bg-white">
          <details v-for="item in section.items" :key="item.q" class="group px-5 py-5 sm:px-6">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-5 text-base font-semibold"><span>{{ item.q }}</span><ChevronDown class="h-5 w-5 shrink-0 text-[#568167] transition group-open:rotate-180" /></summary>
            <p class="mt-3 max-w-3xl text-sm leading-relaxed text-[#68716f]">{{ item.a }}</p>
          </details>
        </div>
      </section>
    </section>
    <section class="border-y border-[#e5e6e1] bg-white px-6 py-16"><div class="mx-auto flex max-w-4xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 class="text-2xl font-semibold">{{ $t('faq.ctaTitle') }}</h2><p class="mt-2 text-sm text-[#68716f]">{{ $t('faq.ctaDescription') }}</p></div><NuxtLinkLocale :to="{ path: '/login', query: { mode: 'register' } }" class="inline-flex items-center rounded-lg bg-[#1f5c4d] px-5 py-3 text-sm font-semibold text-white">{{ $t('faq.startFree') }} <ArrowRight class="ml-2 h-4 w-4" /></NuxtLinkLocale></div></section>
    <SiteFooter />
  </main>
</template>
