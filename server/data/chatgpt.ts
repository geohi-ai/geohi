import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import type { CaptureRequest } from './types.js';
import { openAiAnalysisBody } from './geo-analysis.js';
export const model = process.env.CHATGPT_MODEL ?? process.env.OPENAI_MODEL ?? 'gpt-5.5';
export const endpoint = process.env.CHATGPT_ENDPOINT ?? process.env.OPENAI_ENDPOINT ?? 'https://api.openai.com/v1/chat/completions';
export const apiKey = process.env.CHATGPT_API_KEY ?? process.env.OPENAI_API_KEY;
export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) return mockResponse(request);
  const payload = await postJson(endpoint, { authorization: `Bearer ${apiKey}` }, openAiAnalysisBody(model, request.query), 'ChatGPT');
  return result(request, extractResponse(payload, 'ChatGPT'));
}
