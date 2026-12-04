import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import type { CaptureRequest } from './types.js';
import { geminiAnalysisBody } from './geo-analysis.js';
export const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
export const endpoint = process.env.GEMINI_ENDPOINT ?? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
export const apiKey = process.env.GEMINI_API_KEY;
export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) return mockResponse(request);
  const url = endpoint.includes('?') ? `${endpoint}&key=${encodeURIComponent(apiKey)}` : `${endpoint}?key=${encodeURIComponent(apiKey)}`;
  const payload = await postJson(url, {}, geminiAnalysisBody(model, request.query), 'Gemini');
  return result(request, extractResponse(payload, 'Gemini'));
}
