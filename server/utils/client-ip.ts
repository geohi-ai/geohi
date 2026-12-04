import ipaddr from 'ipaddr.js'
import { getRequestIP, type H3Event } from 'h3'

export function isPublicIpv4(value: string | null | undefined) {
  if (!value || !ipaddr.isValid(value)) return false
  const parsed = ipaddr.parse(value)
  return parsed.kind() === 'ipv4' && parsed.range() === 'unicast'
}

export function getPublicClientIp(event: H3Event) {
  const forwarded = [
    event.node.req.headers['cf-connecting-ip'],
    event.node.req.headers['true-client-ip'],
    event.node.req.headers['x-real-ip'],
    event.node.req.headers['x-forwarded-for']
  ]
  for (const header of forwarded) {
    const values = Array.isArray(header) ? header : typeof header === 'string' ? header.split(',') : []
    const candidate = values.map((value) => value.trim()).find(isPublicIpv4)
    if (candidate) return candidate
  }
  const direct = getRequestIP(event)
  return direct && isPublicIpv4(direct) ? direct : null
}
