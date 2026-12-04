<script setup lang="ts">
import { ArrowRight, Menu, X } from 'lucide-vue-next'
import geohiIcon from '~/assets/img/geohi-icon.png'

const menuOpen = ref(false)
const sessionUser = ref<any>(null)
onMounted(async () => {
  try {
    const session = await $fetch<any>('/api/auth/get-session')
    sessionUser.value = session?.user || null
  } catch { sessionUser.value = null }
})

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-50 border-b border-[#e5e6e1]/80 bg-[#f8f7f4]/95 backdrop-blur">
    <nav class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
      <NuxtLinkLocale to="/" class="flex items-center gap-2 text-xl font-bold tracking-tight" @click="closeMenu">
        <img :src="geohiIcon" alt="" class="h-8 w-8 rounded-lg object-contain" />
        GeoHi
      </NuxtLinkLocale>

      <div class="hidden items-center gap-4 text-sm text-[#68716f] lg:gap-7 md:flex">
        <NuxtLinkLocale to="/#how">{{ $t('nav.how') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/pricing">{{ $t('nav.pricing') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/about">{{ $t('nav.about') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/faq">{{ $t('common.faq') }}</NuxtLinkLocale>
        <NuxtLinkLocale to="/contact">{{ $t('nav.contact') }}</NuxtLinkLocale>
        <!-- <a href="#resources">{{ $t('nav.resources') }}</a> -->
      </div>

      <div class="flex items-center gap-3">
        <div class="hidden md:block"><LanguageSwitcher /></div>
        <NuxtLinkLocale v-if="!sessionUser" to="/login" class="hidden px-4 py-2 text-sm font-semibold md:block">{{ $t('nav.signIn') }}</NuxtLinkLocale>
        <span v-else class="hidden max-w-32 truncate px-2 text-sm text-[#68716f] md:block" :title="sessionUser.name || sessionUser.email">{{ sessionUser.name || sessionUser.email }}</span>
        <NotificationBell v-if="sessionUser" />
        <NuxtLinkLocale :to="sessionUser ? '/dashboard' : { path: '/login', query: { mode: 'register' } }" class="hidden rounded-full bg-[#1f5c4d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16483d] md:block">
          {{ sessionUser ? $t('common.openDashboard') : $t('nav.start') }} <ArrowRight class="ml-1 inline h-4 w-4" />
        </NuxtLinkLocale>
        <button
          type="button"
          class="grid h-9 w-9 place-items-center md:hidden"
          :aria-label="menuOpen ? $t('common.closeMenu') : $t('common.openMenu')"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <X v-if="menuOpen" class="h-6 w-6" />
          <Menu v-else class="h-6 w-6" />
        </button>
      </div>
    </nav>

    <div v-if="menuOpen" class="border-t border-[#e5e6e1] px-6 py-5 text-sm md:hidden">
      <div class="mx-auto max-w-7xl space-y-3">
        <NuxtLinkLocale class="block" to="/#how" @click="closeMenu">{{ $t('nav.how') }}</NuxtLinkLocale>
        <NuxtLinkLocale class="block" to="/pricing" @click="closeMenu">{{ $t('nav.pricing') }}</NuxtLinkLocale>
        <NuxtLinkLocale class="block" to="/about" @click="closeMenu">{{ $t('nav.about') }}</NuxtLinkLocale>
        <NuxtLinkLocale class="block" to="/faq" @click="closeMenu">{{ $t('common.faq') }}</NuxtLinkLocale>
        <NuxtLinkLocale class="block" to="/contact" @click="closeMenu">{{ $t('nav.contact') }}</NuxtLinkLocale>
        <!-- <a class="block" href="#resources" @click="closeMenu">{{ $t('nav.resources') }}</a> -->
        <NuxtLinkLocale class="block font-semibold" :to="sessionUser ? '/dashboard' : { path: '/login', query: { mode: 'register' } }" @click="closeMenu">{{ sessionUser ? $t('common.openDashboard') : $t('nav.start') }}</NuxtLinkLocale>
        <div class="border-t border-[#e5e6e1] pt-3">
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  </header>
</template>
