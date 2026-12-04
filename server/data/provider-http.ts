import { config } from './config.js';
import type { CaptureRequest } from './types.js';

export type ProviderResponse = { answer: string; citations: Array<{ title?: string; url: string }>; raw?: unknown };

type GeoArticle = {
  rank: number;
  title: string;
  url: string;
  content: string;
  snippet_summary: string;
  mentioned_brands: string[];
};

type GeoAnalysis = { search_query: string; articles: GeoArticle[] };

export function mockResponse(request: CaptureRequest) {
  return { provider: request.provider, query: request.query, answer: `[mock:${request.provider}] ${request.query}`, citations: [], capturedAt: new Date().toISOString(), mock: true };
}

export function logProviderRequest(provider: string, details: Record<string, unknown>) {
  if (!config.LOG_PROVIDER_REQUESTS) return;
  console.info(`[provider-http] ${provider}`, JSON.stringify(details, null, 2));
}

function textParts(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (!Array.isArray(value)) return [];
  return value.flatMap((part: any) => {
    if (typeof part === 'string') return [part];
    return (part?.type === 'text' || part?.type == null) && typeof part?.text === 'string' ? [part.text] : [];
  });
}

function parsedJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return undefined; }
}

export function jsonObjects(text: string): Record<string, unknown>[] {
  const objects: Record<string, unknown>[] = [];
  for (let start = 0; start < text.length; start++) {
    if (text[start] !== '{') continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let end = start; end < text.length; end++) {
      const char = text[end]!;
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') inString = true;
      else if (char === '{') depth++;
      else if (char === '}' && --depth === 0) {
        const parsed = parsedJson(text.slice(start, end + 1));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          objects.push(parsed as Record<string, unknown>);
        }
        break;
      }
    }
  }
  return objects;
}

function normalizeGeoAnalysis(value: unknown): GeoAnalysis {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('top-level JSON value must be an object');
  const record = value as Record<string, unknown>;
  if (typeof record.search_query !== 'string') throw new Error('search_query must be a string');
  if (!Array.isArray(record.articles)) throw new Error('articles must be an array');

  const articles = record.articles.map((article, index): GeoArticle => {
    const item = article && typeof article === 'object' && !Array.isArray(article)
      ? article as Record<string, unknown>
      : undefined;
    const prefix = `articles[${index}]`;
    if (!item) throw new Error(`${prefix} must be an object`);
    if (!Number.isInteger(item.rank)) throw new Error(`${prefix}.rank must be an integer`);
    for (const key of ['title', 'url', 'content', 'snippet_summary'] as const) {
      if (typeof item[key] !== 'string') throw new Error(`${prefix}.${key} must be a string`);
    }
    if (!Array.isArray(item.mentioned_brands) || !item.mentioned_brands.every((brand) => typeof brand === 'string')) {
      throw new Error(`${prefix}.mentioned_brands must be an array of strings`);
    }
    return {
      rank: item.rank as number,
      title: item.title as string,
      url: item.url as string,
      content: item.content as string,
      snippet_summary: item.snippet_summary as string,
      mentioned_brands: item.mentioned_brands as string[]
    };
  });

  return { search_query: record.search_query, articles };
}

function wasTruncated(body: any): boolean {
  return body?.stop_reason === 'max_tokens'
    || body?.finish_reason === 'length'
    || body?.choices?.[0]?.finish_reason === 'length'
    || body?.candidates?.some((candidate: any) => candidate?.finishReason === 'MAX_TOKENS');
}

export function extractResponse(body: any, provider = 'Provider'): ProviderResponse {
  if (wasTruncated(body)) throw new Error(`${provider} response was truncated at the output token limit`);

  const candidates = [
    body?.choices?.[0]?.message?.content,
    body?.content,
    body?.output_text,
    body?.candidates?.[0]?.content?.parts,
    body?.answer,
    body?.text
  ].map(textParts).filter((parts) => parts.length > 0);

  // Tool-enabled responses can contain search/tool blocks followed by the final
  // answer, and the answer itself may be in a later text block. Prefer a whole
  // JSON object from the last text blocks over an earlier commentary block.
  const candidateTexts = candidates.flatMap((parts) => [...parts].reverse().concat(parts.length > 1 ? [parts.join('')] : []));
  let structured: GeoAnalysis | undefined;
  let validationError: unknown;
  for (const text of candidateTexts) {
    const direct = parsedJson(text);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      try {
        structured = normalizeGeoAnalysis(direct);
      } catch (error) {
        validationError ??= error;
      }
      // A complete JSON document that fails validation must not be replaced by
      // one of its nested objects (for example an article object).
      if (structured) break;
      continue;
    }

    for (const parsed of jsonObjects(text).reverse()) {
      try {
        structured = normalizeGeoAnalysis(parsed);
        break;
      } catch (error) {
        validationError ??= error;
      }
    }
    if (structured) break;
  }
  if (!structured) {
    const detail = validationError instanceof Error ? validationError.message : 'no complete JSON object found';
    throw new Error(`${provider} returned incomplete or invalid GEO JSON: ${detail}`);
  }

  const answer = JSON.stringify(structured);
  const annotationSources = body?.choices?.[0]?.message?.annotations
    ?.map((annotation: any) => annotation?.url_citation ?? annotation)
    .filter((source: any) => source?.url);
  const sources = annotationSources?.length ? annotationSources : (body?.citations ?? body?.sources ?? structured.articles);
  const citations = Array.isArray(sources) ? sources.map((source: any) => typeof source === 'string' ? { url: source } : { title: source.title, url: source.url ?? source.link }).filter((source: { url?: string }) => source.url) : [];
  return { answer, citations, raw: body };
}

export async function postJson(endpoint: string, headers: Record<string, string>, body: unknown, provider = 'Provider', timeoutMs = config.REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    logProviderRequest(provider, { phase: 'request', method: 'POST', url: endpoint, body });
    const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    logProviderRequest(provider, { phase: 'response', method: 'POST', url: endpoint, status: response.status, statusText: response.statusText, body: payload });
    if (!response.ok) throw new Error(`provider returned ${response.status}: ${JSON.stringify(payload).slice(0, 500)}`);
    return payload;
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new Error(`${provider} request timed out after ${timeoutMs}ms`);
    }
    if (error instanceof TypeError && error.message === 'fetch failed') {
      throw new Error(`${provider} request failed for ${new URL(endpoint).origin}${new URL(endpoint).pathname}: fetch failed`);
    }
    throw error;
  } finally { clearTimeout(timer); }
}

export function result(request: CaptureRequest, response: ProviderResponse, mock = false) {
  return { ...request, ...response, capturedAt: new Date().toISOString(), mock };
}
