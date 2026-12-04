<script setup lang="ts">
const props = defineProps<{ published: string; modified: string }>()
const { t, locale } = useI18n()

function formatDate(value: string) {
  return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(`${value}T00:00:00Z`))
}
</script>

<template>
  <div class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8b9290]">
    <span>{{ t('editorial.byPrefix') }} <NuxtLinkLocale to="/about" rel="author" class="font-medium text-[#53645c] underline underline-offset-2">{{ t('editorial.author') }}</NuxtLinkLocale></span>
    <span aria-hidden="true">·</span>
    <time :datetime="props.published">{{ t('editorial.published', { date: formatDate(props.published) }) }}</time>
    <span aria-hidden="true">·</span>
    <time :datetime="props.modified">{{ t('editorial.updated', { date: formatDate(props.modified) }) }}</time>
  </div>
</template>
