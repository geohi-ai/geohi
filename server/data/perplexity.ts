import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import type { CaptureRequest } from './types.js';
import { perplexityAnalysisBody } from './geo-analysis.js';
export const model = process.env.PERPLEXITY_MODEL ?? (process.env.PERPLEXITY_BASE_URL ? 'perplexity-search' : 'gpt-5.4-search');
function compatibleEndpoint(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  return /\/v1$/i.test(base) ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}
export const endpoint = process.env.PERPLEXITY_ENDPOINT
  ?? (process.env.PERPLEXITY_BASE_URL ? compatibleEndpoint(process.env.PERPLEXITY_BASE_URL) : 'https://api.perplexity.ai/chat/completions');
export const apiKey = process.env.PERPLEXITY_API_KEY ?? process.env.PERPLEXITY_MCP_TOKEN;
export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) return mockResponse(request);
  const payload = await postJson(endpoint, { authorization: `Bearer ${apiKey}` }, perplexityAnalysisBody(model, request.query), 'Perplexity');
  return result(request, extractResponse(payload, 'Perplexity'));
}
