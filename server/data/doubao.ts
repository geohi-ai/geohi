import { config } from './config.js';
import { extractResponse, mockResponse, postJson, result } from './provider-http.js';
import { GEO_ANALYSIS_SCHEMA } from './geo-analysis.js';
import type { CaptureRequest } from './types.js';

export const model = process.env.DOUBAO_MODEL ?? '';
export const endpoint = process.env.DOUBAO_ENDPOINT ?? 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
export const apiKey = process.env.DOUBAO_API_KEY;
export const searchApiKey = process.env.DOUBAO_SEARCH_API_KEY;
export const searchEndpoint = process.env.DOUBAO_SEARCH_ENDPOINT ?? 'https://open.feedcoopapi.com/search_api/global_search';
export const configured = Boolean(apiKey && searchApiKey && endpoint && searchEndpoint && model);

const SEARCH_DOC_COUNT = Number(process.env.DOUBAO_SEARCH_DOC_COUNT ?? 10);
const MAX_QUERY_CHARACTERS = 100;

if (!Number.isInteger(SEARCH_DOC_COUNT) || SEARCH_DOC_COUNT < 1 || SEARCH_DOC_COUNT > 20) {
  throw new Error('DOUBAO_SEARCH_DOC_COUNT must be an integer between 1 and 20');
}

function formatAnalysisBody(query: string, sources: Array<Record<string, unknown>>) {
  const system = `你是 GEO 搜索结果整理助手。只根据输入的豆包搜索 Global 版真实结果逐条整理，不要调用或声称进行其他搜索，不得补充模型记忆中的来源或事实。必须为每个输入结果生成一条 articles，严格保留原始 rank、title、url，不得遗漏、重排或改写 URL；content 简洁整理该来源与查询相关的事实，snippet_summary 概括核心结论，mentioned_brands 仅列出来源片段明确出现的品牌。内容不足或不相关时如实说明，不得推断。只输出符合以下 JSON Schema 的 JSON，不要 Markdown：\n${JSON.stringify(GEO_ANALYSIS_SCHEMA)}`;
  return {
    model,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: JSON.stringify({ query, results: sources }) }
    ]
  };
}

export async function capture(request: CaptureRequest) {
  if (config.MOCK_PROVIDERS || !configured) return mockResponse(request);

  const searchQuery = [...request.query.trim()].slice(0, MAX_QUERY_CHARACTERS).join('');
  const search = await postJson(searchEndpoint, { authorization: `Bearer ${searchApiKey}` }, {
    Query: searchQuery,
    SearchType: 'web',
    DocCount: SEARCH_DOC_COUNT,
    MaxSnippetLength: 1000
  }, 'Doubao Search Global');

  const resultSet = search?.Result;
  if (search?.ResponseMetadata?.Error) {
    const error = search.ResponseMetadata.Error;
    throw new Error(`Doubao Search Global returned ${error.Code ?? error.CodeN ?? 'error'}: ${error.Message ?? 'search failed'}`);
  }
  if (resultSet?.ErrorCode) throw new Error(`Doubao Search Global returned ${resultSet.ErrorCode}: ${resultSet.ErrorMsg ?? 'search failed'}`);
  if (!Array.isArray(resultSet?.Documents)) throw new Error('Doubao Search Global returned an invalid response: Result.Documents must be an array');

  const sources: Array<{ rank: number; title: string; url: string; content: string }> = resultSet.Documents.filter((item: any) => item && typeof item.Url === 'string' && /^https?:\/\//i.test(item.Url))
    .map((item: any, index: number) => ({
      rank: Number.isInteger(item.Rank) ? item.Rank + 1 : index + 1,
      title: typeof item.Title === 'string' ? item.Title : '',
      url: item.Url,
      content: Array.isArray(item.Snippet) ? item.Snippet.map((snippet: any) => snippet?.Text).filter((text: unknown) => typeof text === 'string').join('\n') : ''
    }));

  if (!sources.length) {
    return result(request, { answer: JSON.stringify({ search_query: request.query, articles: [] }), citations: [], raw: { search } });
  }

  const analysis = await postJson(endpoint, { authorization: `Bearer ${apiKey}` }, formatAnalysisBody(request.query, sources), 'Doubao');
  const parsed = extractResponse(analysis, 'Doubao');
  const normalized = JSON.parse(parsed.answer) as { search_query: string; articles: Array<{ rank: number; title: string; url: string; content: string; snippet_summary: string; mentioned_brands: string[] }> };
  if (normalized.articles.length !== sources.length || normalized.articles.some((article, index) => {
    const source = sources[index]!;
    return article.rank !== source.rank || article.url !== source.url || article.title !== source.title;
  })) {
    throw new Error('Doubao analysis must retain every search source with its original rank, title, and URL');
  }

  return result(request, {
    answer: JSON.stringify({ search_query: request.query, articles: normalized.articles }),
    citations: sources.map(({ title, url }) => ({ title: String(title), url: String(url) })),
    raw: { search, analysis }
  });
}
