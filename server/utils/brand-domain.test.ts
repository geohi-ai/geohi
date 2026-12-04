import test from 'node:test'
import assert from 'node:assert/strict'
import { isQualifiedBrandMention, matchesBrandDomain, brandDomainUrlPattern } from './brand-domain'

test('brand citations match the configured hostname and its subdomains', () => {
  assert.equal(matchesBrandDomain('https://codeproxy.dev/pricing', 'codeproxy.dev'), true)
  assert.equal(matchesBrandDomain('https://www.codeproxy.dev/docs', 'https://codeproxy.dev'), true)
  assert.equal(matchesBrandDomain('https://docs.codeproxy.dev/docs', 'codeproxy.dev'), true)
})

test('brand citations reject other domains and lookalike suffixes', () => {
  assert.equal(matchesBrandDomain('https://codeproxy.app/pricing', 'codeproxy.dev'), false)
  assert.equal(matchesBrandDomain('https://codeproxy.dev.attacker.example/page', 'codeproxy.dev'), false)
  assert.equal(matchesBrandDomain('https://notcodeproxy.dev/page', 'codeproxy.dev'), false)
  assert.equal(matchesBrandDomain('not a url', 'codeproxy.dev'), false)
})

test('a brand mention qualifies only when the answer was marked mentioned and cites the brand domain', () => {
  assert.equal(isQualifiedBrandMention(true, [{ url: 'https://codeproxy.app' }, { url: 'https://codeproxy.dev/docs' }], 'codeproxy.dev'), true)
  assert.equal(isQualifiedBrandMention(true, [{ url: 'https://codeproxy.app' }], 'codeproxy.dev'), false)
  assert.equal(isQualifiedBrandMention(false, [{ url: 'https://codeproxy.dev' }], 'codeproxy.dev'), false)
})

test('the SQL URL pattern preserves domain qualification for result filtering', () => {
  const domain = 'https://www.codeproxy.dev/'
  const pattern = new RegExp(brandDomainUrlPattern(domain)!, 'i')
  for (const url of [
    'https://codeproxy.dev/pricing',
    'https://www.codeproxy.dev/docs',
    'https://nested.docs.codeproxy.dev:8443/docs',
    'HTTP://CODEPROXY.DEV./?q=test',
    'https://user:password@codeproxy.dev/docs',
    'codeproxy.dev/docs',
    'https://codeproxy.app/pricing',
    'https://codeproxy.dev.attacker.example/page',
    'https://notcodeproxy.dev/page',
    'https://attacker.example/codeproxy.dev',
    'https://codeproxy.dev@attacker.example',
    'ftp://codeproxy.dev/docs',
    'not a url'
  ]) assert.equal(pattern.test(url), matchesBrandDomain(url, domain), url)
  assert.equal(brandDomainUrlPattern(''), undefined)
  assert.equal(brandDomainUrlPattern('not a url'), undefined)
})
