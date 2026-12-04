<script setup lang="ts">
const { t } = useI18n()
const config = useRuntimeConfig()
const content = useTranslatedMessages('privacyPage')
usePageSeo(() => ({ title: `${t('privacyPage.title')} | GeoHi`, description: t('privacyPage.description'), author: t('editorial.author'), datePublished: '2026-10-27', dateModified: '2026-12-02' }))
</script>

<template>
  <main class="min-h-screen bg-[#f8f7f4] text-[#17201f]">
    <HeaderMenu />
    <div class="h-[72px]" aria-hidden="true" />
    <section class="mx-auto max-w-4xl px-6 pb-12 pt-20 lg:pt-28">
      <p class="text-xs font-semibold uppercase tracking-[.2em] text-[#568167]">{{ $t('privacyPage.eyebrow') }}</p>
      <h1 class="mt-4 text-5xl font-semibold leading-tight sm:text-6xl">{{ $t('privacyPage.title') }}</h1>
      <p class="mt-6 max-w-3xl text-lg leading-relaxed text-[#68716f]">{{ $t('privacyPage.description') }}</p>
      <EditorialByline published="2026-10-27" modified="2026-12-02" />
    </section>
    <section class="mx-auto max-w-4xl space-y-5 px-6 pb-24">
      <article v-for="section in content.sections" :key="section.title" class="rounded-2xl border border-[#e5e6e1] bg-white p-6 sm:p-8">
        <h2 class="text-2xl font-semibold">{{ section.title }}</h2>
        <p class="mt-3 whitespace-pre-line leading-7 text-[#56645e]">{{ section.body.replace('{email}', config.public.contactEmail) }}</p>
      </article>
    </section>
    <SiteFooter />
  </main>
</template>
