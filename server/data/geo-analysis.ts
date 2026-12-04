export const GEO_ANALYSIS_SYSTEM_PROMPT = '你是一个专业的生成式引擎优化（GEO）分析助手。你需要根据用户提交的关键词进行联网搜索，提取相关文章信息，并精准按指定的 JSON Schema 输出分析结果。请确保提取的 content 包含完整的命中上下文。';
export const GEO_ANALYSIS_SCHEMA = { type: 'object', properties: { search_query: { type: 'string', description: '本次联网搜索所针对的 GEO 核心查询词/目标关键词' }, articles: { type: 'array', description: '搜索命中的文章列表', items: { type: 'object', properties: { rank: { type: 'integer', description: '文章在搜索/引用中的相对排序或索引权重（从 1 开始）' }, title: { type: 'string', description: '命中的文章或页面标题' }, url: { type: 'string', description: '命中的文章完整 URL 地址' }, content: { type: 'string', description: '命中关键词或品牌的相关上下文核心内容/引用片段' }, snippet_summary: { type: 'string', description: '该文章核心观点的简要摘要' }, mentioned_brands: { type: 'array', description: '文章中提及的相关品牌或竞品词列表', items: { type: 'string' } } }, required: ['rank', 'title', 'url', 'content', 'snippet_summary', 'mentioned_brands'], additionalProperties: false } } }, required: ['search_query', 'articles'], additionalProperties: false } as const;
export const GEO_RESPONSE_FORMAT = { type: 'json_schema', json_schema: { name: 'geohi_search_analysis_response', strict: true, schema: GEO_ANALYSIS_SCHEMA } } as const;
export const GEO_TOOLS = [{ type: 'web_search' }] as const;
// Ark Chat Completions enables Doubao Search Custom through the top-level
// web_search_options switch. It is not a `tools` entry.
export function chatCompletionsAnalysisBody(model: string, query: string) {
  const sourceGuidance = '必须先使用联网搜索检索用户查询，再仅根据实际搜索结果整理 articles。不得凭模型记忆补充来源，不得编造文章、URL 或引用；没有相关搜索结果时返回空 articles 数组。没有可靠来源时返回空 articles 数组。';
  return {
    model,
    response_format: { type: 'json_object' },
    web_search_options: {},
    messages: [
      {
        role: 'system',
        content: `你是一个专业的生成式引擎优化（GEO）分析助手。根据用户查询和你已有的知识输出分析结果。${sourceGuidance}仅输出符合以下 JSON Schema 的完整 JSON 对象，不要输出 Markdown 或思考文本：\n${JSON.stringify(GEO_ANALYSIS_SCHEMA)}`
      },
      { role: 'user', content: query }
    ]
  };
}
export function openAiAnalysisBody(model: string, query: string) { return { model, tools: GEO_TOOLS, response_format: GEO_RESPONSE_FORMAT, messages: [{ role: 'system', content: GEO_ANALYSIS_SYSTEM_PROMPT }, { role: 'user', content: query }] }; }
export function claudeAnalysisBody(model: string, query: string) {
  return {
    model,
    max_tokens: 8192,
    tools: [{ type: 'web_search_20260209', name: 'web_search' }],
    output_config: { format: { type: 'json_schema', schema: GEO_ANALYSIS_SCHEMA } },
    system: `${GEO_ANALYSIS_SYSTEM_PROMPT}每篇文章都必须包含 rank、title、url、content、snippet_summary、mentioned_brands 六个字段；没有搜索结果时返回空 articles 数组。`,
    messages: [{ role: 'user', content: `请通过联网搜索，查找与 '${query}' 相关的最新文章及资讯，并严格按照 JSON Schema 返回结果。` }]
  };
}
export function grokAnalysisBody(model: string, query: string) {
  return {
    model,
    max_tokens: 4096,
    tools: [{ type: 'web_search_20260209', name: 'web_search' }],
    output_config: { format: { type: 'json_schema', schema: GEO_ANALYSIS_SCHEMA } },
    messages: [{ role: 'user', content: `${GEO_ANALYSIS_SYSTEM_PROMPT}请通过联网搜索，查找与 '${query}' 相关的最新文章及资讯，提取相关页面并严格按要求的 JSON Schema 返回提取结果。` }]
  };
}
export function perplexityAnalysisBody(model: string, query: string) {
  return {
    model,
    stream: false,
    messages: [
      {
        role: 'system',
        content: `${GEO_ANALYSIS_SYSTEM_PROMPT}\n你必须【严格且仅输出】无 Markdown 包装的纯 JSON 字符串，绝不能包含 Markdown json 标记或任何思考文本。\n\n必须严格使用以下 JSON 键名和结构，不得自定义或修改任何字段名：\n${JSON.stringify({ search_query: '字符串', articles: [{ rank: 1, title: '文章标题', url: '必须是文章的真实原始 URL，严禁输出 vertexaisearch 或 google 重定向链接', content: '命中关键词的核心上下文段落', snippet_summary: '核心观点摘要', mentioned_brands: ['提及品牌'] }] })}`
      },
      { role: 'user', content: `请联网搜索 '${query}'，提取相关页面并严格按 System 中的 JSON 格式返回结果。` }
    ]
  };
}
export function geminiAnalysisBody(model: string, query: string) {
  return {
    model,
    tools: [{ type: 'web_search' }],
    messages: [
      {
        role: 'system',
        content: `${GEO_ANALYSIS_SYSTEM_PROMPT}\n你必须【严格且仅输出】无 Markdown 包装的纯 JSON 字符串，绝不能包含 Markdown json 标记或任何思考文本。\n\n必须严格使用以下 JSON 键名和结构，不得自定义或修改任何字段名：\n${JSON.stringify({ search_query: '字符串', articles: [{ rank: 1, title: '文章标题', url: '必须是文章的真实原始 URL，严禁输出 vertexaisearch 或 google 重定向链接', content: '命中关键词的核心上下文段落', snippet_summary: '核心观点摘要', mentioned_brands: ['提及品牌'] }] })}`
      },
      { role: 'user', content: `请联网搜索 '${query}'，提取相关页面并严格按 System 中的 JSON 格式返回结果。` }
    ]
  };
}
