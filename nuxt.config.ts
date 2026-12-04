const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://geohi.ai').replace(/\/$/, '')

const allowSignup = process.env.GEOHI_ALLOW_SIGNUP !== 'false'

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss', '@nuxtjs/i18n'],
  i18n: {
    restructureDir: '.',
    strategy: 'prefix_except_default',
    defaultLocale: 'en',
    baseUrl: siteUrl,
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'zh', language: 'zh-CN', name: '简体中文', file: 'zh.json' }
    ],
    langDir: 'locales/'
  },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: 'GeoHi | GEO & AI Search Visibility',
      meta: [
        { name: 'description', content: 'GeoHi is an open-source, lightweight GEO platform with self-hosted private deployment and local application data control.' },
        { name: 'theme-color', content: '#f8f7f4' }
      ],
      link: [{ rel: 'preconnect', href: 'https://fonts.googleapis.com' }]
    }
  },
  nitro: {
    // Bundle each entities version with its callers so Nitro does not share one external across incompatible versions.
    externals: { inline: ['entities'] }
  },
  runtimeConfig: {
    betterAuthSecret: process.env.BETTER_AUTH_SECRET,
    databaseUrl: process.env.DATABASE_URL,
    serviceToken: process.env.GEOHI_SERVICE_TOKEN,
    enabledChannels: process.env.GEOHI_ENABLED_CHANNELS || '',
    geoDataUrl: process.env.GEOHI_DATA_URL || 'http://localhost:4000',
    geoDataTriggerPath: process.env.GEOHI_DATA_TRIGGER_PATH || '/v1/projects/{brandId}/collect',
    geoDataPromptSuggestionsPath: process.env.GEOHI_DATA_PROMPT_SUGGESTIONS_PATH || '/v1/projects/{brandId}/prompt-suggestions',
    geoDataPromptSupplementPath: process.env.GEOHI_DATA_PROMPT_SUPPLEMENT_PATH || process.env.GEOHI_DATA_PROMPT_SUGGESTIONS_PATH || '/v1/projects/{brandId}/prompt-suggestions',
    geoDataCompetitorMonitorPath: process.env.GEOHI_DATA_COMPETITOR_MONITOR_PATH || '/v1/projects/{brandId}/competitor-monitor',
    geoDataContentOptimizationPath: process.env.GEOHI_DATA_CONTENT_OPTIMIZATION_PATH || '/v1/projects/{brandId}/content-optimization',
    geoDataContentOptimizationTimeoutMs: 1_260_000,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
    smtpHost: process.env.SMTP_HOST,
    smtpPort: process.env.SMTP_PORT || '465',
    smtpUsername: process.env.SMTP_USERNAME,
    smtpPassword: process.env.SMTP_PASSWORD,
    smtpFrom: process.env.SMTP_FROM,
    smtpSecure: process.env.SMTP_SECURE !== 'false',
    smtpName: process.env.SMTP_NAME || 'geohi.ai',
    allowSignup,
    adminEmails: process.env.GEOHI_ADMIN_EMAILS || '',
    feishuRegistrationWebhookUrl: '',
    feishuRegistrationWebhookSecret: '',
    public: {
      siteUrl,
      plausibleScriptUrl: '',
      plausibleDomain: '',
      contactEmail: process.env.NUXT_PUBLIC_CONTACT_EMAIL || 'c2500338766@icloud.com',
      geoHiSameAs: process.env.NUXT_PUBLIC_GEO_HI_SAME_AS || 'https://github.com/geohi-ai',
      socialImage: process.env.NUXT_PUBLIC_SOCIAL_IMAGE || '',
      socialLinks: {
        discord: process.env.NUXT_PUBLIC_DISCORD_URL || 'https://discord.gg/geohi',
        telegram: process.env.NUXT_PUBLIC_TELEGRAM_URL || 'https://t.me/geohi',
        github: process.env.NUXT_PUBLIC_GITHUB_URL || 'https://github.com/geohi-ai'
      },
      allowSignup
    }
  }
})
