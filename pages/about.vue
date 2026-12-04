<script setup lang="ts">
const { t } = useI18n()
const content = useTranslatedMessages('about')
usePageSeo(() => ({
  title: `${t('about.title')} | GeoHi`,
  description: t('about.description'),
  schemaType: 'AboutPage',
  author: t('editorial.author'),
  datePublished: '2026-10-27',
  dateModified: '2026-12-02'
}))
</script>

<template>
  <main class="min-h-screen bg-[#f8f7f4] text-[#17201f]">
    <HeaderMenu />
    <div class="h-[72px]" aria-hidden="true" />
    <section class="mx-auto max-w-4xl px-6 pb-12 pt-20 lg:pt-28">
      <p class="text-xs font-semibold uppercase tracking-[.2em] text-[#568167]">{{ $t('about.eyebrow') }}</p>
      <h1 class="mt-4 text-5xl font-semibold leading-tight sm:text-6xl">{{ $t('about.title') }}</h1>
      <p class="mt-6 max-w-3xl text-lg leading-relaxed text-[#68716f]">{{ $t('about.description') }}</p>
      <EditorialByline published="2026-10-27" modified="2026-12-02" />
    </section>
    <section class="mx-auto max-w-4xl px-6 pb-12" aria-labelledby="about-facts-title">
      <h2 id="about-facts-title" class="mb-4 text-2xl font-semibold">{{ $t('about.factsTitle') }}</h2>
      <div class="overflow-x-auto rounded-2xl border border-[#dfe4dc] bg-white">
        <table class="w-full min-w-[560px] border-collapse text-left">
          <caption class="sr-only">{{ $t('about.factsTitle') }}</caption>
          <tbody class="divide-y divide-[#edf0ea]">
            <tr v-for="fact in content.facts" :key="fact.label" class="align-top">
              <th scope="row" class="w-[30%] bg-[#f5f7f2] px-5 py-4 text-sm font-semibold text-[#17201f]">{{ fact.label }}</th>
              <td class="px-5 py-4 text-sm leading-relaxed text-[#56645e]">{{ fact.value }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section class="mx-auto max-w-4xl space-y-5 px-6 pb-24">
      <article v-for="section in content.sections" :key="section.title" class="rounded-2xl border border-[#e5e6e1] bg-white p-6 sm:p-8">
        <h2 class="text-2xl font-semibold">{{ section.title }}</h2>
        <p class="mt-3 leading-7 text-[#56645e]">{{ section.body }}</p>
      </article>
    </section>
    <SiteFooter />
  </main>
</template>
