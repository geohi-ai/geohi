<script setup lang="ts">
const { locale, locales, setLocale } = useI18n()

const localeFlags: Record<string, string> = {
  en: '\ud83c\uddfa\ud83c\uddf8',
  zh: '\ud83c\udde8\ud83c\uddf3'
}
</script>
<template>
  <label class="inline-flex h-9 items-center gap-2 text-xs text-[#68716f]">
    <span class="sr-only">{{ $t('language') }}</span>
    <select
      :value="locale"
      :aria-label="$t('language')"
      class="h-9 cursor-pointer rounded-md border border-[#dfe4dc] bg-white px-2 text-xs outline-none"
      @change="setLocale(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="item in locales" :key="item.code" :value="item.code">
        {{ localeFlags[item.code] || '' }} {{ item.name }}
      </option>
    </select>
  </label>
</template>
