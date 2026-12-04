import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import type { CaptureRequest } from './types.js';
import { grokAnalysisBody } from './geo-analysis.js';
export const model = process.env.GROK_MODEL ?? process.env.XAI_MODEL ?? 'grok-4.7';
export const endpoint = process.env.GROK_ENDPOINT ?? process.env.XAI_ENDPOINT ?? 'https://api.x.ai/v1/chat/completions';
export const apiKey = process.env.GROK_API_KEY ?? process.env.XAI_API_KEY;
export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) return mockResponse(request);
  const payload = await postJson(endpoint, { authorization: `Bearer ${apiKey}` }, grokAnalysisBody(model, request.query), 'Grok');
  return result(request, extractResponse(payload, 'Grok'));
}
