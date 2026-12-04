<script setup lang="ts">
const props = defineProps<{
  text?: string | null
  brandName?: string
}>()

const segments = computed(() => {
  const text = props.text || ''
  const brand = props.brandName?.trim()
  if (!text || !brand) return [{ text, highlighted: false }]

  const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const matcher = new RegExp(escaped, 'giu')
  const result: Array<{ text: string, highlighted: boolean }> = []
  let lastIndex = 0
  for (const match of text.matchAll(matcher)) {
    const index = match.index ?? 0
    if (index > lastIndex) result.push({ text: text.slice(lastIndex, index), highlighted: false })
    result.push({ text: match[0], highlighted: true })
    lastIndex = index + match[0].length
  }
  if (lastIndex < text.length) result.push({ text: text.slice(lastIndex), highlighted: false })
  return result.length ? result : [{ text, highlighted: false }]
})
</script>

<template>
  <template v-for="(segment, index) in segments" :key="index">
    <mark v-if="segment.highlighted" class="rounded-sm bg-[#f5df8c] px-0.5 text-[#3f3520]">{{ segment.text }}</mark>
    <template v-else>{{ segment.text }}</template>
  </template>
</template>
