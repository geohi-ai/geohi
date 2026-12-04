import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'

// Generation can run several model calls before sending response headers.
// Use Node HTTP directly to avoid fetch's independent headers timeout.
export function requestContentGeneration(url: string, apiKey: string, body: unknown, timeoutMs: number): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const target = new URL(url)
    if (!['http:', 'https:'].includes(target.protocol)) return reject(new Error('Unsupported content generation URL'))
    const payload = JSON.stringify(body)
    const request = (target.protocol === 'https:' ? httpsRequest : httpRequest)(target, {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) }
    }, (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('error', reject)
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        let data: any
        try { data = text ? JSON.parse(text) : null } catch {
          reject(Object.assign(new Error('Invalid content generation response'), { statusCode: 502 }))
          return
        }
        const status = response.statusCode || 502
        if (status < 200 || status >= 300) {
          reject(Object.assign(new Error(data?.error || data?.message || `Content generation failed (${status})`), { statusCode: status, data }))
          return
        }
        resolve(data)
      })
    })
    // A single absolute deadline also covers connections and reading the body.
    const timer = setTimeout(() => request.destroy(Object.assign(
      new Error('Content generation response timed out; check saved drafts before generating again'),
      { statusCode: 504 }
    )), timeoutMs)
    request.on('close', () => clearTimeout(timer))
    request.on('error', reject)
    // Never retry a generation POST: the service may already have saved it.
    request.end(payload)
  })
}
