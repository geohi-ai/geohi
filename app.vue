<script setup lang="ts">
const localeHead = useLocaleHead()
const config = useRuntimeConfig()
const socialImage = String(config.public.socialImage || '').trim()
const sameAs = String(config.public.geoHiSameAs || '').split(',').map((url) => url.trim()).filter((value) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
})

useHead(() => ({
  ...localeHead.value,
  meta: [
    ...(localeHead.value.meta || []),
    { property: 'og:site_name', content: 'GeoHi' },
    { name: 'twitter:site', content: 'https://geohi.ai' },
    ...(socialImage ? [
      { property: 'og:image', content: socialImage },
      { name: 'twitter:image', content: socialImage }
    ] : [])
  ],
  script: [{
    key: 'geohi-organization-jsonld',
    type: 'application/ld+json',
    children: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${config.public.siteUrl}/#organization`,
          name: 'GeoHi',
          url: `${config.public.siteUrl}/`,
          logo: `${config.public.siteUrl}/favicon.ico`,
          email: config.public.contactEmail,
          ...(sameAs.length ? { sameAs } : {})
        },
        {
          '@type': 'Organization',
          '@id': `${config.public.siteUrl}/#editorial-team`,
          name: 'GeoHi Team',
          url: `${config.public.siteUrl}/about`,
          parentOrganization: { '@id': `${config.public.siteUrl}/#organization` }
        },
        {
          '@type': 'WebSite',
          '@id': `${config.public.siteUrl}/#website`,
          name: 'GeoHi',
          url: `${config.public.siteUrl}/`,
          inLanguage: ['en-US', 'zh-CN'],
          publisher: { '@id': `${config.public.siteUrl}/#organization` }
        }
      ]
    })
  }]
}))
</script>
<template>
  <NuxtPage />
</template>
