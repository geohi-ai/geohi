import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import type { CaptureRequest } from './types.js';
import { claudeAnalysisBody } from './geo-analysis.js';
export const model = process.env.CLAUDE_MODEL ?? process.env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5';
export const endpoint = process.env.CLAUDE_ENDPOINT ?? process.env.ANTHROPIC_ENDPOINT ?? 'https://api.anthropic.com/v1/messages';
export const apiKey = process.env.CLAUDE_API_KEY ?? process.env.ANTHROPIC_API_KEY;
export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) return mockResponse(request);
  const body = claudeAnalysisBody(model, request.query);
  body.max_tokens = Number(process.env.CLAUDE_MAX_TOKENS ?? body.max_tokens);
  const payload = await postJson(endpoint, { 'x-api-key': apiKey, 'anthropic-version': process.env.CLAUDE_ANTHROPIC_VERSION ?? '2023-06-01' }, body, 'Claude');
  return result(request, extractResponse(payload, 'Claude'));
}
