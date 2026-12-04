import { lookup } from 'node:dns'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import ipaddr from 'ipaddr.js'
import { decodeHTML } from 'entities'
import { parse, TEXT_NODE, type Node } from 'ultrahtml'
import { querySelectorAll } from 'ultrahtml/selector'

export const productTypes = {
  saas: { label: 'SaaS / software', sections: [['Product & features', 'product|feature|solution|integration'], ['Documentation & support', 'docs|documentation|guide|help|support|api'], ['Pricing & customer evidence', 'pricing|plan|customer|case-stud|testimonial']] },
  ecommerce: { label: 'E-commerce', sections: [['Products & specifications', 'product|collection|catalog|specification'], ['Purchase & delivery', 'pricing|shipping|delivery|return|warranty'], ['Support & reviews', 'review|faq|help|contact|support']] },
  service: { label: 'Service business', sections: [['Services & expertise', 'service|solution|expertise|industry'], ['Results & credentials', 'case-stud|portfolio|testimonial|about|team'], ['Engagement & contact', 'pricing|process|consult|contact|booking']] },
  media: { label: 'Publisher / media', sections: [['Topics & publications', 'topic|category|article|news|publication'], ['Editorial authority', 'author|editorial|about|policy'], ['Subscriptions & contact', 'subscribe|subscription|contact|newsletter']] },
  docs: { label: 'Developer product', sections: [['Getting started', 'start|install|quickstart|tutorial|guide'], ['API & reference', 'api|reference|sdk|documentation|docs'], ['Examples & releases', 'example|changelog|release|github|support']] }
} as const
export type ProductType = keyof typeof productTypes

export function publicUrl(value: string) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || (url.port && !['80', '443'].includes(url.port))) throw new Error('Invalid public URL')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || (ipaddr.isValid(host) && ipaddr.process(host).range() !== 'unicast')) throw new Error('Private URL')
  url.hash = ''
  return url
}

export async function readProductPage(input: string): Promise<{ html: string; url: URL }> {
  const deadline = Date.now() + 12000
  let url = publicUrl(input)
  for (let redirects = 0; redirects <= 4; redirects++) {
    const result = await new Promise<{ html?: string; location?: string }>((resolve, reject) => {
      const remaining = deadline - Date.now()
      if (remaining <= 0) return reject(new Error('timeout'))
      const request = (url.protocol === 'https:' ? httpsRequest : httpRequest)(url, {
        headers: { 'user-agent': 'GeoHi/1.0', accept: 'text/html', 'accept-encoding': 'identity' },
        lookup: (hostname, options, callback) => lookup(hostname, { ...options, all: true }, (error, addresses) => {
          if (error || !addresses.length || addresses.some(({ address }) => ipaddr.process(address).range() !== 'unicast')) return callback(new Error('Private URL'), [] as any)
          if (options.all) callback(null, addresses); else callback(null, addresses[0].address, addresses[0].family)
        })
      }, (response) => {
        const status = response.statusCode || 0
        if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) { response.destroy(); return resolve({ location: response.headers.location }) }
        if (status < 200 || status >= 300 || !response.headers['content-type']?.toLowerCase().includes('text/html')) { response.destroy(); return reject(new Error('Invalid page')) }
        let size = 0; const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => { size += chunk.length; if (size > 1_000_000) request.destroy(new Error('Too large')); else chunks.push(chunk) })
        response.on('end', () => resolve({ html: Buffer.concat(chunks).toString('utf8') })); response.on('error', reject)
      })
      const timer = setTimeout(() => request.destroy(new Error('timeout')), remaining); request.on('close', () => clearTimeout(timer)); request.on('error', reject); request.end()
    })
    if (result.html !== undefined) return { html: result.html, url }
    url = publicUrl(new URL(result.location!, url).href)
  }
  throw new Error('Too many redirects')
}

function text(node: Node): string { if (node.type === TEXT_NODE) return node.value; if ('name' in node && ['script', 'style', 'noscript'].includes(node.name)) return ''; return 'children' in node ? node.children.map(text).join(' ') : '' }
function clean(value: string) { return decodeHTML(value.replace(/\s+/g, ' ').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 600)) }
function markdown(value: string) { return clean(value).replace(/[\\`*_[\]<>#]/g, '\\$&') }

export function generateLlmsTxt(html: string, url: URL, type: ProductType) {
  const document = parse(html); const nodes = (selector: string) => querySelectorAll(document, selector)
  const title = clean(text(nodes('h1')[0] || nodes('title')[0] || document)); const meta = nodes('meta').find((node) => ['description', 'og:description'].includes((node.attributes.name || node.attributes.property || '').toLowerCase())); const description = clean(meta?.attributes.content || '')
  const headings = [...new Set(nodes('h2, h3').map((node) => clean(text(node))).filter(Boolean))].slice(0, 12); if (!title || (!description && !headings.length)) throw new Error('No usable content')
  const links = new Map<string, { label: string; href: string }>()
  for (const node of nodes('a')) { try { const href = new URL(node.attributes.href, url); const label = clean(text(node)); if (!label || href.origin !== url.origin || !['http:', 'https:'].includes(href.protocol) || href.username || href.password || !node.attributes.href || node.attributes.href.startsWith('#')) continue; href.hash = ''; if (href.href !== url.href) links.set(href.href, { label, href: href.href }) } catch {} }
  const lines = [`# ${markdown(title)}`, '', `> ${markdown(description || title)}`, '', `Product category: ${productTypes[type].label}.`, '', '## Product overview', `- [Product page](${url.href}): ${markdown(description || title)}`]; const assigned = new Set<string>()
  for (const [section, pattern] of productTypes[type].sections) { const matches = [...links.values()].filter((link) => !assigned.has(link.href) && new RegExp(pattern, 'i').test(`${link.label} ${link.href}`)).slice(0, 8); if (!matches.length) continue; lines.push('', `## ${section}`, ...matches.map((link) => { assigned.add(link.href); return `- [${markdown(link.label)}](${link.href})` })) }
  if (headings.length) lines.splice(4, 0, 'Topics covered on the product page:', ...headings.map((heading) => `- ${markdown(heading)}`), '')
  return { title, content: `${lines.join('\n')}\n`, pageCount: assigned.size + 1 }
}
