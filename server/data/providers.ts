import * as chatgpt from './chatgpt'
import * as claude from './claude'
import * as gemini from './gemini'
import * as grok from './grok'
import * as perplexity from './perplexity'
import * as deepseek from './deepseek'
import * as doubao from './doubao'
import * as googleAiOverviews from './google-ai-overviews'
import type { CaptureRequest, Provider } from './types'
import { config } from './config'

type Adapter = {
  capture: (request: CaptureRequest) => Promise<any>
  model: string
  apiKey?: string
  endpoint: string
  configured?: boolean
}

const adapters: Record<Provider, Adapter> = {
  chatgpt, claude, gemini, grok, perplexity, deepseek, doubao,
  'google-ai-overviews': googleAiOverviews
}

export function providerModel(provider: Provider) {
  return adapters[provider].model
}

export function providerInfo() {
  return Object.fromEntries(Object.entries(adapters).map(([provider, adapter]) => [provider, {
    configured: adapter.configured ?? Boolean(adapter.apiKey && adapter.endpoint && (provider === 'google-ai-overviews' || adapter.model)),
    mock: config.MOCK_PROVIDERS
  }]))
}

export function capture(request: CaptureRequest) {
  return adapters[request.provider].capture(request)
}
