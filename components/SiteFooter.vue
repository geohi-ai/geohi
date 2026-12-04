<script setup lang="ts">
import geohiIcon from '~/assets/img/geohi-icon.png'
import { Github, Mail, MessageCircle, Send } from 'lucide-vue-next'

const config = useRuntimeConfig()
const socialLinks = [
  { key: 'email', icon: Mail, url: `mailto:${config.public.contactEmail}` },
  { key: 'discord', icon: MessageCircle, url: config.public.socialLinks.discord },
  { key: 'telegram', icon: Send, url: config.public.socialLinks.telegram },
  { key: 'github', icon: Github, url: config.public.socialLinks.github },
  { key: 'x', icon: null, url: config.public.socialLinks.x }
]

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-10 text-sm text-[#68716f] lg:px-10">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <NuxtLinkLocale to="/" class="flex items-center gap-2 font-semibold text-[#1f5c4d]"><img :src="geohiIcon" alt="" class="h-7 w-7 rounded-md object-contain" />GeoHi</NuxtLinkLocale>
      <nav :aria-label="$t('common.footerNavigation')" class="flex flex-wrap gap-x-5 gap-y-2 text-xs">
        <NuxtLinkLocale to="/about" class="hover:text-[#1f5c4d]">{{ $t('nav.about') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/contact" class="hover:text-[#1f5c4d]">{{ $t('nav.contact') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/pricing" class="hover:text-[#1f5c4d]">{{ $t('nav.pricing') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/faq" class="hover:text-[#1f5c4d]">{{ $t('common.faq') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/privacy" class="hover:text-[#1f5c4d]">{{ $t('common.privacy') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/terms" class="hover:text-[#1f5c4d]">{{ $t('common.terms') }}</NuxtLinkLocale>
      </nav>
      <nav :aria-label="$t('common.socialLinks')" class="flex items-center gap-2">
        <a
          v-for="social in socialLinks"
          :key="social.key"
          :href="social.url"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#dfe4dc] text-[#568167] transition-colors hover:border-[#1f5c4d] hover:bg-[#edf4e8] hover:text-[#1f5c4d]"
          :aria-label="$t(`contact.${social.key}`)"
        >
          <component v-if="social.icon" :is="social.icon" class="h-4 w-4" aria-hidden="true" />
          <span v-else class="text-sm font-bold leading-none" aria-hidden="true">X</span>
        </a>
      </nav>
    </div>
    <div class="flex flex-col gap-2 border-t border-[#e5e6e1] pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
      <span>© {{ currentYear }} GeoHi. {{ $t('common.footer') }}</span>
      <span>{{ $t('editorial.byPrefix') }} <NuxtLinkLocale to="/about" rel="author" class="font-medium underline underline-offset-2">{{ $t('editorial.author') }}</NuxtLinkLocale></span>
    </div>
  </footer>
</template>
