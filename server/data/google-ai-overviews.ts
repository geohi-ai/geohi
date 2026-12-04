import { config } from './config.js';
import { logProviderRequest, mockResponse } from './provider-http.js';
import type { CaptureRequest } from './types.js';

export const model = 'google-ai-scraper';
export const endpoint = config.GOOGLE_AI_OVERVIEWS_ENDPOINT ?? '';
export const apiKey = config.GOOGLE_AI_OVERVIEWS_API_KEY;
export const configured = Boolean(endpoint);

type GoogleAiScraperResponse = {
  query?: unknown;
  query_id?: unknown;
  thread_id?: unknown;
  markdown?: unknown;
  citations?: unknown;
  mentioned_brands?: unknown;
  mentionedBrands?: unknown;
  error?: unknown;
};

type Citation = { title?: string; url: string };

function normalizeMentionedBrands(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((brand): brand is string => typeof brand === 'string' && Boolean(brand.trim())).map((brand) => brand.trim()))];
}

function textMentionsBrand(text: string, brand: string): boolean {
  return Boolean(brand.trim()) && text.toLocaleLowerCase().includes(brand.trim().toLocaleLowerCase());
}

function normalizeCitations(value: unknown): Citation[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((citation): Citation | undefined => {
      if (typeof citation === 'string') return { url: citation };
      if (!citation || typeof citation !== 'object') return undefined;
      const item = citation as Record<string, unknown>;
      const url = typeof item.url === 'string' ? item.url : typeof item.link === 'string' ? item.link : undefined;
      if (!url) return undefined;
      const title = typeof item.title === 'string' ? item.title : undefined;
      return title ? { title, url } : { url };
    })
    .filter((citation): citation is Citation => Boolean(citation));
}

function scraperUrl(request: CaptureRequest): string {
  const serviceEndpoint = config.GOOGLE_AI_OVERVIEWS_ENDPOINT;
  if (!serviceEndpoint) throw new Error('Google AI Overviews endpoint is not configured');
  const url = new URL(`${serviceEndpoint.replace(/\/$/, '')}/ask`);
  url.searchParams.set('q', request.query);
  url.searchParams.set('mode', config.GOOGLE_AI_OVERVIEWS_MODE);
  return url.toString();
}

export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS) return mockResponse(request);
  if (!config.GOOGLE_AI_OVERVIEWS_ENDPOINT) throw new Error('Google AI Overviews endpoint is not configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.GOOGLE_AI_OVERVIEWS_TIMEOUT_MS);
  try {
    const url = scraperUrl(request);
    logProviderRequest('Google AI Overviews', { phase: 'request', method: 'GET', url });
    const response = await fetch(url, {
      headers: {
        accept: 'application/json',
        ...(config.GOOGLE_AI_OVERVIEWS_API_KEY ? { authorization: `Bearer ${config.GOOGLE_AI_OVERVIEWS_API_KEY}` } : {})
      },
      signal: controller.signal
    });
    const responseText = await response.text();
    let responseBody: unknown;
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      responseBody = responseText;
    }
    logProviderRequest('Google AI Overviews', {
      phase: 'response',
      method: 'GET',
      url,
      status: response.status,
      statusText: response.statusText,
      body: responseBody
    });
    let payload: GoogleAiScraperResponse;
    try {
      payload = JSON.parse(responseText) as GoogleAiScraperResponse;
    } catch {
      payload = {};
    }
    if (!response.ok) {
      throw new Error(`Google AI Overviews service returned ${response.status}: ${JSON.stringify(payload).slice(0, 500)}`);
    }
    if (typeof payload.error === 'string' && payload.error) {
      throw new Error(`Google AI Overviews service failed: ${payload.error}`);
    }
    if (typeof payload.markdown !== 'string' || !payload.markdown.trim()) {
      throw new Error('Google AI Overviews service returned no markdown answer');
    }

    const citations = normalizeCitations(payload.citations);
    const responseBrands = normalizeMentionedBrands(payload.mentioned_brands ?? payload.mentionedBrands);
    const brandName = (request.metadata?.brandName ?? request.metadata?.projectName)?.trim();
    const mentionedBrands = responseBrands.length
      ? responseBrands
      : brandName && textMentionsBrand(payload.markdown as string, brandName) ? [brandName] : [];
    const articles = citations.map((citation, index) => ({
      rank: index + 1,
      title: citation.title || citation.url,
      url: citation.url,
      content: payload.markdown as string,
      snippet_summary: (payload.markdown as string).slice(0, 300),
      mentioned_brands: mentionedBrands
    }));

    return {
      ...request,
      answer: JSON.stringify({
        search_query: typeof payload.query === 'string' ? payload.query : request.query,
        articles
      }),
      citations,
      raw: payload,
      capturedAt: new Date().toISOString(),
      mock: false
    };
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new Error(`Google AI Overviews request timed out after ${config.GOOGLE_AI_OVERVIEWS_TIMEOUT_MS}ms`);
    }
    if (error instanceof TypeError && error.message === 'fetch failed') {
      throw new Error(`Google AI Overviews request failed for ${new URL(config.GOOGLE_AI_OVERVIEWS_ENDPOINT!).origin}`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
