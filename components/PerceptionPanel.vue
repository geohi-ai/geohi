<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
defineProps<{ insights: any }>()
</script>

<template>
  <section class="mt-8 grid gap-6 xl:grid-cols-2">
    <section class="rounded-xl border border-[#e5e6e1] bg-white p-5 sm:p-6">
      <h2 class="text-lg font-semibold">{{ $t('ui.ai_perception') }}</h2>
      <p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.what_models_are_saying_about_this_brand') }}</p>
      <div class="mt-6 grid grid-cols-2 gap-3">
        <div class="rounded-lg bg-[#f5f7f2] p-4"><div class="text-xs text-[#68716f]">{{ $t('ui.unsupported_claims') }}</div><div class="mt-2 text-2xl font-semibold">{{ insights?.perception?.unsupportedClaims || 0 }}</div></div>
      </div>
      <div class="mt-6 space-y-3">
        <div v-for="claim in insights?.perception?.topClaims" :key="claim.id" class="rounded-lg border border-[#edf0ea] p-3"><div class="text-sm">{{ claim.claim }}</div><div class="mt-1 text-[11px] text-[#8b9290]">{{ claim.claimType }} · {{ claim.supported === false ? t('ui.needs_evidence') : t('ui.supported') }}</div></div>
        <p v-if="!insights?.perception?.topClaims?.length" class="py-8 text-center text-sm text-[#9ba39f]">{{ $t('ui.structured_claims_will_appear_after_the_first_analysis_run') }}</p>
      </div>
    </section>
    <section class="rounded-xl border border-[#e5e6e1] bg-white p-5 sm:p-6">
      <h2 class="text-lg font-semibold">{{ $t('ui.competitive_and_source_signals') }}</h2>
      <p class="mt-1 text-xs text-[#8b9290]">{{ $t('ui.the_sources_and_brands_shaping_ai_answers') }}</p>
      <h3 class="mt-6 text-xs font-semibold uppercase tracking-wider text-[#8b9290]">{{ $t('ui.top_competitors') }}</h3>
      <div class="mt-3 space-y-2"><div v-for="item in insights?.competitors" :key="item.id" class="flex items-center justify-between rounded-lg border border-[#edf0ea] p-3 text-sm"><span>{{ item.name }}</span><span class="text-xs text-[#568167]">{{ $t('messages.mentions', { count: item.mentionCount }) }}</span></div><p v-if="!insights?.competitors?.length" class="py-5 text-sm text-[#9ba39f]">{{ $t('ui.no_competitor_observations_yet') }}</p></div>
      <h3 class="mt-6 text-xs font-semibold uppercase tracking-wider text-[#8b9290]">{{ $t('ui.high_impact_sources') }}</h3>
      <div class="mt-3 space-y-2"><div v-for="item in insights?.sources?.slice(0, 5)" :key="item.id" class="flex items-center justify-between rounded-lg border border-[#edf0ea] p-3 text-sm"><span class="truncate">{{ item.domain }}</span><span class="text-xs text-[#568167]">{{ $t('messages.authorityScore', { score: item.authority }) }}</span></div><p v-if="!insights?.sources?.length" class="py-5 text-sm text-[#9ba39f]">{{ $t('ui.no_source_profiles_yet') }}</p></div>
    </section>
  </section>
</template>
