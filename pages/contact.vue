<script setup lang="ts">
import { Github, MessageCircle, Send } from 'lucide-vue-next'

const { t } = useI18n()
const config = useRuntimeConfig()
const socialLinks = [
  { key: 'discord', icon: MessageCircle, url: config.public.socialLinks.discord },
  { key: 'telegram', icon: Send, url: config.public.socialLinks.telegram },
  { key: 'github', icon: Github, url: config.public.socialLinks.github },
  { key: 'x', icon: null, url: config.public.socialLinks.x }
]
usePageSeo(() => ({
  title: `${t('contact.title')} | GeoHi`,
  description: t('contact.description'),
  schemaType: 'ContactPage',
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
      <p class="text-xs font-semibold uppercase tracking-[.2em] text-[#568167]">{{ $t('contact.eyebrow') }}</p>
      <h1 class="mt-4 text-5xl font-semibold leading-tight sm:text-6xl">{{ $t('contact.title') }}</h1>
      <p class="mt-6 max-w-2xl text-lg leading-relaxed text-[#68716f]">{{ $t('contact.description') }}</p>
      <EditorialByline published="2026-10-27" modified="2026-12-02" />
    </section>
    <section class="mx-auto grid max-w-4xl gap-5 px-6 pb-24 md:grid-cols-2">
      <article class="rounded-2xl border border-[#e5e6e1] bg-white p-6 sm:p-8">
        <h2 class="text-2xl font-semibold">{{ $t('contact.emailLabel') }}</h2>
        <a class="mt-5 inline-flex text-lg font-semibold text-[#1f5c4d] underline underline-offset-4" :href="`mailto:${config.public.contactEmail}`">{{ config.public.contactEmail }}</a>
        <p class="mt-4 text-sm leading-relaxed text-[#68716f]">{{ $t('contact.emailNote') }}</p>
      </article>
      <article class="rounded-2xl border border-[#b6c2b5] bg-[#edf4e8] p-6 sm:p-8">
        <h2 class="text-2xl font-semibold">{{ $t('contact.accountTitle') }}</h2>
        <p class="mt-3 text-sm leading-relaxed text-[#68716f]">{{ $t('contact.accountDescription') }}</p>
        <NuxtLinkLocale :to="{ path: '/login', query: { mode: 'register' } }" class="mt-6 inline-flex items-center rounded-full bg-[#1f5c4d] px-5 py-3 text-sm font-semibold text-white">{{ $t('contact.accountCta') }} <span class="ml-2">→</span></NuxtLinkLocale>
      </article>
      <article class="rounded-2xl border border-[#e5e6e1] bg-white p-6 sm:col-span-2 sm:p-8">
        <h2 class="text-2xl font-semibold">{{ $t('contact.communityTitle') }}</h2>
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-[#68716f]">{{ $t('contact.communityDescription') }}</p>
        <div class="mt-6 grid gap-3 sm:grid-cols-3">
          <a
            v-for="social in socialLinks"
            :key="social.key"
            :href="social.url"
            target="_blank"
            rel="noopener noreferrer"
            class="group flex items-center gap-3 rounded-xl border border-[#e5e6e1] px-4 py-3 transition-colors hover:border-[#9bb59a] hover:bg-[#f5f8f2]"
          >
            <component v-if="social.icon" :is="social.icon" class="h-5 w-5 text-[#1f5c4d]" aria-hidden="true" />
            <span v-else class="w-5 text-center text-sm font-bold text-[#1f5c4d]" aria-hidden="true">X</span>
            <span class="font-semibold text-[#17201f]">{{ $t(`contact.${social.key}`) }}</span>
            <span class="ml-auto text-[#568167] transition-transform group-hover:translate-x-0.5" aria-hidden="true">↗</span>
          </a>
        </div>
      </article>
    </section>
    <SiteFooter />
  </main>
</template>
