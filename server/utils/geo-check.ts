import { lookup } from 'node:dns'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import ipaddr from 'ipaddr.js'
import { parse, TEXT_NODE, type Node } from 'ultrahtml'
import { querySelectorAll } from 'ultrahtml/selector'
import { publicUrl, readProductPage } from './llms-txt'

type Finding = { label: string, status: 'pass' | 'partial' | 'fail', evidence: string, recommendation?: string }
type Dimension = { id: string, title: string, findings: Finding[] }

async function readResource(input: string, accept: string): Promise<{ status: number, body: string, headers: Record<string, string | string[] | undefined>, url: URL }> {
  let url = publicUrl(input)
  const deadline = Date.now() + 12000
  for (let redirects = 0; redirects <= 4; redirects++) {
    const result = await new Promise<{ status: number, body: string, headers: Record<string, string | string[] | undefined>, location?: string }>((resolve, reject) => {
      const request = (url.protocol === 'https:' ? httpsRequest : httpRequest)(url, {
        headers: { 'user-agent': 'GeoHi-GEO-Check/1.0', accept, 'accept-encoding': 'identity' },
        lookup: (hostname, options, callback) => lookup(hostname, { ...options, all: true }, (error, addresses) => {
          if (error || !addresses.length || addresses.some(({ address }) => ipaddr.process(address).range() !== 'unicast')) return callback(new Error('Private URL'), [] as any)
          if (options.all) callback(null, addresses); else callback(null, addresses[0].address, addresses[0].family)
        })
      }, (response) => {
        const status = response.statusCode || 0
        if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) { response.destroy(); return resolve({ status, body: '', headers: response.headers, location: response.headers.location }) }
        let size = 0
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => { size += chunk.length; if (size > 1_000_000) request.destroy(new Error('Resource too large')); else chunks.push(chunk) })
        response.on('end', () => resolve({ status, body: Buffer.concat(chunks).toString('utf8'), headers: response.headers }))
        response.on('error', reject)
      })
      const timer = setTimeout(() => request.destroy(new Error('timeout')), Math.max(1, deadline - Date.now()))
      request.on('close', () => clearTimeout(timer)); request.on('error', reject); request.end()
    })
    if (!result.location) return { ...result, url }
    url = publicUrl(new URL(result.location, url).href)
  }
  throw new Error('Too many redirects')
}

function text(node: Node): string {
  if (node.type === TEXT_NODE) return node.value
  if ('name' in node && ['script', 'style', 'noscript'].includes(node.name)) return ''
  return 'children' in node ? node.children.map(text).join(' ') : ''
}
function clean(value: string) { return value.replace(/\s+/g, ' ').trim() }
const recommendations: Record<string, string> = {
  'robots.txt 可访问': '在站点根目录发布可公开读取的 robots.txt，并确认服务器不会返回 403 或 404。',
  'AI 搜索爬虫未被明确屏蔽': '检查 robots.txt 中的通配与专用规则，为 OAI-SearchBot、PerplexityBot、Claude-SearchBot 开放需要被引用的公开页面。',
  '页面未声明 noindex': '移除公开页面上的 noindex/none 元标签或 X-Robots-Tag 禁止索引指令。',
  '可读取服务端 HTML 正文': '让标题、核心说明和主要正文在首屏 HTML 中直接输出，避免内容仅在客户端 JavaScript 执行后加载。',
  'llms.txt 可访问': '在域名根目录发布 /llms.txt，概述品牌事实、核心页面和权威资料链接。',
  'XML sitemap 可访问': '生成并发布有效的 XML sitemap，在 robots.txt 中声明其地址。',
  'canonical URL 已声明': '在页面 head 中添加指向该页面首选 URL 的 rel=canonical 链接。',
  '页面声明语言': '给 html 根元素添加准确的 lang 属性，例如 lang="zh-CN" 或 lang="en"。',
  'URL 路径简洁可读': '使用简短、可读且稳定的路径，避免编码字符和无意义参数。',
  'JSON-LD 可解析': '添加语法有效的 JSON-LD，并用 Schema.org Validator 检查格式。',
  '组织或发布者实体': '添加 Organization 或 Person 实体，补充名称、官网、logo、联系方式和官方 sameAs 资料。',
  '内容类型与作者日期': '按页面内容添加 Article、FAQPage、Product 或 SoftwareApplication 等类型，并补齐 author、datePublished、dateModified。',
  '存在清晰标题层级': '为页面设置一个清晰的 H1，并用 H2/H3 按主题组织正文。',
  '有可摘取的正文段落': '将关键答案拆成多个自包含段落，每段集中回答一个具体问题。',
  '使用列表或表格组织信息': '把步骤、规格或对比信息整理成 HTML 列表或表格，便于机器提取。',
  '包含可核验的数据或统计': '加入与主题相关、可追溯来源的具体数据或统计，并标明口径和出处。',
  '包含引文或直接引述': '补充有出处的专家观点或原始材料引文，明确说话者和来源链接。',
  '包含外部引用链接': '为关键事实链接到可信的一手资料、研究或官方来源。',
  '使用 HTTPS': '为域名配置 TLS 证书，并将 HTTP 请求重定向到 HTTPS。',
  '作者身份可识别': '在内容页展示作者姓名或编辑团队，并关联作者简介或 About 页面。',
  '发布日期或更新日期可读': '展示发布时间和更新时间，并使用带 datetime 属性的 time 元素或结构化日期字段。',
  'About / Contact 页面可发现': '从首页或全站导航链接到清晰的 About 与 Contact 页面，并提供真实的组织和联系信息。',
  '有站外来源可核验': '为重要主张提供可信的外部来源链接，优先引用原始研究和官方资料。'
}
function finding(label: string, present: boolean, evidence: string, partial = false): Finding {
  const status = present ? (partial ? 'partial' : 'pass') : 'fail'
  return { label, status, evidence, ...(status !== 'pass' && recommendations[label] ? { recommendation: recommendations[label] } : {}) }
}
function blocksBot(robots: string, bot: string) {
  const groups: Array<{ agents: string[], rules: string[] }> = []
  let current: { agents: string[], rules: string[] } | undefined
  for (const rawLine of robots.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    if (!line) continue
    const [rawKey, ...parts] = line.split(':')
    const key = rawKey.trim().toLowerCase(); const value = parts.join(':').trim().toLowerCase()
    if (key === 'user-agent') {
      if (!current || current.rules.length) { current = { agents: [], rules: [] }; groups.push(current) }
      current.agents.push(value)
    } else if (key === 'disallow' && current && value) current.rules.push(value)
  }
  const specific = groups.filter((group) => group.agents.some((agent) => agent !== '*' && bot.includes(agent)))
  const matches = specific.length ? specific : groups.filter((group) => group.agents.includes('*'))
  return matches.some((group) => group.rules.includes('/'))
}

export async function checkGeoSite(input: string) {
  const requested = publicUrl(input)
  const page = await readProductPage(requested.href)
  const document = parse(page.html)
  const nodes = (selector: string) => querySelectorAll(document, selector)
  const meta = (name: string) => nodes('meta').find((node) => (node.attributes.name || '').toLowerCase() === name.toLowerCase())?.attributes.content || ''
  const canonical = nodes('link').find((node) => (node.attributes.rel || '').toLowerCase().split(/\s+/).includes('canonical'))?.attributes.href || ''
  const jsonLd = nodes('script[type="application/ld+json"]').flatMap((node) => {
    try {
      const raw = 'children' in node ? node.children.map((child) => child.type === TEXT_NODE ? child.value : '').join('') : ''
      const value = JSON.parse(raw)
      return Array.isArray(value) ? value : value['@graph'] ? value['@graph'] : [value]
    } catch { return [] }
  })
  const schemaTypes = jsonLd.flatMap((item: any) => Array.isArray(item['@type']) ? item['@type'] : [item['@type']]).filter(Boolean)
  const pageText = clean(text(document))
  const absolute = (path: string) => new URL(path, page.url).href
  const getOptional = async (path: string, accept: string) => {
    try { const result = await readResource(absolute(path), accept); return result.status >= 200 && result.status < 300 ? result.body : '' } catch { return '' }
  }
  const [robots, llms, sitemap] = await Promise.all([
    getOptional('/robots.txt', 'text/plain'), getOptional('/llms.txt', 'text/plain, text/markdown'), getOptional('/sitemap.xml', 'application/xml, text/xml')
  ])
  const aiRobotsBlocked = ['oai-searchbot', 'perplexitybot', 'claude-searchbot'].some((bot) => blocksBot(robots, bot))
  const robotsMeta = `${meta('robots')} ${meta('googlebot')}`.toLowerCase()
  const xRobots = String((await readResource(page.url.href, 'text/html')).headers['x-robots-tag'] || '').toLowerCase()
  const structuredPresent = schemaTypes.length > 0
  const headings = nodes('h1, h2, h3')
  const bodyParagraphs = nodes('p').map((node) => clean(text(node))).filter((value) => value.length > 40)
  const citedLinks = nodes('a').filter((node) => {
    try { return new URL(node.attributes.href || '', page.url).origin !== page.url.origin && Boolean(node.attributes.href) } catch { return false }
  })
  const hasNumericEvidence = /\b\d+(?:[.,]\d+)*(?:%| percent|x|×)?\b/i.test(pageText)
  const hasQuotation = /[“”"]/.test(pageText)
  const authors = nodes('[rel="author"], [itemprop="author"]').length > 0 || Boolean(meta('author'))
  const hasDates = nodes('time[datetime]').length > 0 || jsonLd.some((item: any) => item.datePublished || item.dateModified)
  const routeWords = page.url.pathname.split('/').filter(Boolean).every((part) => !/%[0-9a-f]{2}/i.test(part) && !/[?&=]/.test(part))

  const dimensions: Dimension[] = [
    { id: 'crawler', title: 'AI 爬虫访问', findings: [
      finding('robots.txt 可访问', Boolean(robots), robots ? '已读取 robots.txt' : '未找到或无法读取 robots.txt'),
      finding('AI 搜索爬虫未被明确屏蔽', !aiRobotsBlocked, aiRobotsBlocked ? '检测到搜索爬虫的全站 Disallow 规则' : '未检测到 OAI-SearchBot、PerplexityBot、Claude-SearchBot 的全站屏蔽规则'),
      finding('页面未声明 noindex', !/noindex|none/.test(robotsMeta) && !/noindex|none/.test(xRobots), `meta robots: ${robotsMeta.trim() || '未声明'}；X-Robots-Tag: ${xRobots || '未声明'}`)
    ] },
    { id: 'readability', title: '机器可读性', findings: [
      finding('可读取服务端 HTML 正文', pageText.length > 200, `提取到约 ${pageText.length} 个正文字符`, pageText.length <= 200),
      finding('llms.txt 可访问', Boolean(llms), llms ? `约 ${llms.length} 个字符` : '未找到或无法读取 llms.txt'),
      finding('XML sitemap 可访问', Boolean(sitemap) && /<urlset|<sitemapindex/i.test(sitemap), sitemap ? '检测到 sitemap XML' : '未找到有效的 sitemap XML'),
      finding('canonical URL 已声明', Boolean(canonical), canonical || '未发现 canonical 链接'),
      finding('页面声明语言', Boolean(nodes('html[lang]').length), nodes('html[lang]')[0]?.attributes.lang || 'html 元素缺少 lang 属性'),
      finding('URL 路径简洁可读', routeWords, page.url.pathname || '/', !routeWords)
    ] },
    { id: 'structured', title: '结构化数据', findings: [
      finding('JSON-LD 可解析', structuredPresent, structuredPresent ? `检测到类型：${[...new Set(schemaTypes)].join(', ')}` : '未检测到有效的 JSON-LD'),
      finding('组织或发布者实体', schemaTypes.includes('Organization') || schemaTypes.includes('Person'), schemaTypes.includes('Organization') || schemaTypes.includes('Person') ? '包含 Organization 或 Person' : '缺少 Organization / Person 实体'),
      finding('内容类型与作者日期', schemaTypes.some((type: string) => ['Article', 'NewsArticle', 'BlogPosting', 'FAQPage', 'Product', 'SoftwareApplication'].includes(type)) && jsonLd.some((item: any) => item.author || item.datePublished || item.dateModified), '检查 Article、FAQPage、Product、SoftwareApplication 及作者/日期字段', true)
    ] },
    { id: 'content', title: '内容与可引用性', findings: [
      finding('存在清晰标题层级', headings.some((node) => /^h1$/i.test((node as any).name)) && headings.length > 1, `检测到 ${headings.length} 个 H1-H3 标题`, headings.length > 0 && headings.length < 2),
      finding('有可摘取的正文段落', bodyParagraphs.length >= 3, `检测到 ${bodyParagraphs.length} 个较完整段落`, bodyParagraphs.length > 0 && bodyParagraphs.length < 3),
      finding('使用列表或表格组织信息', nodes('ul, ol, table').length > 0, `检测到 ${nodes('ul, ol, table').length} 处列表或表格`),
      finding('包含可核验的数据或统计', hasNumericEvidence, hasNumericEvidence ? '正文中检测到数字或统计表达' : '正文中未检测到数字或统计表达', true),
      finding('包含引文或直接引述', hasQuotation, hasQuotation ? '正文中检测到引号格式的引述' : '正文中未检测到明显的引述标记', true),
      finding('包含外部引用链接', citedLinks.length > 0, `检测到 ${citedLinks.length} 个站外链接`)
    ] },
    { id: 'trust', title: '信任与 E-E-A-T', findings: [
      finding('使用 HTTPS', page.url.protocol === 'https:', page.url.protocol === 'https:' ? '当前页面使用 HTTPS' : '当前页面使用 HTTP'),
      finding('作者身份可识别', authors, authors ? '页面有 author 标记或署名' : '未检测到 author 元信息或 rel=author'),
      finding('发布日期或更新日期可读', hasDates, hasDates ? '检测到 time[datetime] 或结构化日期' : '未检测到机器可读日期'),
      finding('About / Contact 页面可发现', nodes('a').some((node) => /about|contact|关于|联系/i.test(`${node.attributes.href || ''} ${text(node)}`)), '从首页链接文本和 URL 中查找 About / Contact'),
      finding('有站外来源可核验', citedLinks.length > 0, `检测到 ${citedLinks.length} 个站外链接`)
    ] }
  ]
  const passed = dimensions.reduce((sum, dimension) => sum + dimension.findings.filter((item) => item.status === 'pass').length, 0)
  const total = dimensions.reduce((sum, dimension) => sum + dimension.findings.length, 0)
  return { url: page.url.href, checkedAt: new Date().toISOString(), score: Math.round(passed / total * 100), passed, total, dimensions }
}
