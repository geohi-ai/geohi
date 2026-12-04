import assert from 'node:assert/strict'
import test from 'node:test'
import { generateLlmsTxt, publicUrl, readProductPage, type ProductType } from './llms-txt'

const fixture = `<html><head><title>Acme</title><meta content="Analytics &amp; reporting" name="description"></head><body><h1>Acme</h1><h2>Realtime insights</h2><a href="/features">Features</a><a href="/docs">Docs</a><a href="/pricing">Pricing</a><a href="/shipping">Shipping</a><a href="/services">Services</a><a href="/articles">Articles</a><a href="/quickstart">Quickstart</a><a href="/pricing">Pricing</a><a href="https://external.example/docs">External</a><a href="javascript:alert(1)">Docs</a><a href="http://[invalid">Docs</a></body></html>`

test('generates llms.txt with parsed metadata, unique internal sources and product-specific groups', () => {
  const expected: Record<ProductType, string> = { saas: 'Documentation & support', ecommerce: 'Purchase & delivery', service: 'Services & expertise', media: 'Topics & publications', docs: 'Getting started' }
  for (const [type, section] of Object.entries(expected)) {
    const { content } = generateLlmsTxt(fixture, new URL('https://acme.example/'), type as ProductType)
    assert.ok(content.startsWith('# Acme\n\n> Analytics & reporting'))
    assert.ok(content.includes(`## ${section}`))
    assert.ok(content.includes('Realtime insights'))
    assert.ok(!content.includes('external.example') && !content.includes('javascript:'))
    assert.ok((content.match(/https:\/\/acme.example\/pricing/g) || []).length <= 1)
    assert.ok(content.endsWith('\n'))
  }
})

test('rejects unsupported protocols, private addresses, credentials and custom ports', () => {
  for (const url of ['file:///etc/passwd', 'http://127.0.0.1', 'http://10.0.0.1', 'http://169.254.169.254', 'http://[::1]', 'http://[::ffff:127.0.0.1]', 'http://localhost', 'http://user:pass@example.com', 'http://example.com:9000']) assert.throws(() => publicUrl(url))
  assert.equal(publicUrl('https://example.com/product#details').href, 'https://example.com/product')
})

test('rejects empty or client-only content instead of inventing product facts', () => {
  assert.throws(() => generateLlmsTxt('<title>App</title><script>app()</script>', new URL('https://example.com'), 'saas'))
})

test('rejects private fetch targets before opening a connection', async () => {
  await assert.rejects(readProductPage('http://127.0.0.1/'))
})
