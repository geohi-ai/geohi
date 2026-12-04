const booleanEnv = (name: string, fallback: boolean) => {
  const value = process.env[name]
  if (value === undefined) return fallback
  return value.toLowerCase() === 'true'
}

export const config = {
  MOCK_PROVIDERS: booleanEnv('MOCK_PROVIDERS', process.env.NODE_ENV !== 'production'),
  LOG_PROVIDER_REQUESTS: booleanEnv('LOG_PROVIDER_REQUESTS', false),
  CONTENT_OPTIMIZATION_TIMEOUT_MS: Number(process.env.CONTENT_OPTIMIZATION_TIMEOUT_MS || 300000),
  REQUEST_TIMEOUT_MS: Number(process.env.REQUEST_TIMEOUT_MS || 120000),
  GOOGLE_AI_OVERVIEWS_ENDPOINT: process.env.GOOGLE_AI_OVERVIEWS_ENDPOINT,
  GOOGLE_AI_OVERVIEWS_API_KEY: process.env.GOOGLE_AI_OVERVIEWS_API_KEY,
  GOOGLE_AI_OVERVIEWS_TIMEOUT_MS: Number(process.env.GOOGLE_AI_OVERVIEWS_TIMEOUT_MS || 120000),
  GOOGLE_AI_OVERVIEWS_MODE: process.env.GOOGLE_AI_OVERVIEWS_MODE === 'fast' ? 'fast' : 'pro'
} as const
