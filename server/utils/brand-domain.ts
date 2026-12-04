function hostname(value: string): string | undefined {
  const input = value.trim()
  if (!input) return undefined

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`)
    if (!['http:', 'https:'].includes(url.protocol)) return undefined
    return url.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '') || undefined
  } catch {
    return undefined
  }
}

export function matchesBrandDomain(citationUrl: unknown, brandDomain: string): boolean {
  if (typeof citationUrl !== 'string') return false
  const citedHost = hostname(citationUrl)
  const brandHost = hostname(brandDomain)
  return Boolean(citedHost && brandHost && (citedHost === brandHost || citedHost.endsWith(`.${brandHost}`)))
}

// Used by SQL result filters so qualification happens before LIMIT/OFFSET.
export function brandDomainUrlPattern(brandDomain: string): string | undefined {
  const host = hostname(brandDomain)
  if (!host) return undefined
  const escapedHost = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return `^(?:https?://)?(?:[^/@]*@)?(?:[^/:?#]+\\.)?${escapedHost}\\.?(?::[0-9]+)?(?:[/?#]|$)`
}

export function isQualifiedBrandMention(mentioned: unknown, citations: unknown, brandDomain: string): boolean {
  if (mentioned !== true || !Array.isArray(citations)) return false
  return citations.some((citation) => {
    if (!citation || typeof citation !== 'object') return false
    return matchesBrandDomain((citation as { url?: unknown }).url, brandDomain)
  })
}
