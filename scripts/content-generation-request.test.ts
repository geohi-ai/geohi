import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { requestContentGeneration } from '../server/utils/content-generation-request'

test('generation waits for delayed headers, forwards errors and never retries', async () => {
  let requests = 0
  const server = createServer(async (request, response) => {
    requests++
    assert.equal(request.headers['x-api-key'], 'test-key')
    let body = ''
    for await (const chunk of request) body += chunk
    assert.equal(JSON.parse(body).locale, 'ja')
    if (request.url === '/error') {
      response.writeHead(409, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ error: 'Not eligible', code: 'CONTENT_PROMPT_NOT_UNMENTIONED', requestId: 'req-1' }))
      return
    }
    setTimeout(() => response.end(JSON.stringify({ draft: { id: 'saved' } })), 80)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const url = `http://127.0.0.1:${address.port}`
  try {
    assert.deepEqual(await requestContentGeneration(url, 'test-key', { locale: 'ja' }, 2000), { draft: { id: 'saved' } })
    await assert.rejects(requestContentGeneration(`${url}/error`, 'test-key', { locale: 'ja' }, 2000),
      (error: any) => error.statusCode === 409 && error.data.requestId === 'req-1' && error.data.code === 'CONTENT_PROMPT_NOT_UNMENTIONED')
    await assert.rejects(requestContentGeneration(url, 'test-key', { locale: 'ja' }, 30),
      (error: any) => error.statusCode === 504)
    assert.equal(requests, 3)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
