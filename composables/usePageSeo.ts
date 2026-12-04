type PageSeo = {
  title: string
  description: string
  keywords?: string
  indexable?: boolean
  type?: 'website' | 'article'
  schemaType?: 'WebPage' | 'AboutPage' | 'ContactPage'
  author?: string
  datePublished?: string
  dateModified?: string
}

export function usePageSeo(resolveSeo: () => PageSeo) {
  const route = useRoute()
  const config = useRuntimeConfig()
  const { locale } = useI18n()
  const localeHead = useLocaleHead()

  useHead(() => {
    const seo = resolveSeo()
    const canonicalLink = localeHead.value.link.find((link) => 'rel' in link && link.rel === 'canonical')
    const canonicalUrl = canonicalLink?.href || `${String(config.public.siteUrl).replace(/\/$/, '')}${route.path}`
    const socialImage = String(config.public.socialImage || '').trim()
    const robots = seo.indexable === false ? 'noindex, nofollow' : 'index, follow'

    return {
      title: seo.title,
      meta: [
        { name: 'description', content: seo.description },
        ...(seo.keywords ? [{ name: 'keywords', content: seo.keywords }] : []),
        ...(seo.author ? [{ name: 'author', content: seo.author }] : []),
        { name: 'robots', content: robots },
        { property: 'og:title', content: seo.title },
        { property: 'og:description', content: seo.description },
        { property: 'og:type', content: seo.type || 'website' },
        { property: 'og:url', content: canonicalUrl },
        ...(socialImage ? [{ property: 'og:image', content: socialImage }] : []),
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:site', content: 'https://geohi.ai' },
        { name: 'twitter:title', content: seo.title },
        { name: 'twitter:description', content: seo.description },
        ...(socialImage ? [{ name: 'twitter:image', content: socialImage }] : [])
      ],
      script: seo.indexable !== false && seo.datePublished && seo.dateModified ? [{
        key: `webpage-jsonld-${route.path}`,
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': seo.schemaType || 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: seo.title,
          description: seo.description,
          inLanguage: locale.value === 'zh' ? 'zh-CN' : 'en-US',
          datePublished: seo.datePublished,
          dateModified: seo.dateModified,
          author: { '@id': `${String(config.public.siteUrl).replace(/\/$/, '')}/#editorial-team` },
          publisher: { '@id': `${String(config.public.siteUrl).replace(/\/$/, '')}/#organization` }
        })
      }] : []
    }
  })
}
