// Exercise the actual extraction task with a local stream. No outbound requests.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler from '../api/model.js'

const url = 'https://news.example/story'
const sentence = 'The library will open at noon on Saturday.'
const html = '<article><p>' + sentence + '</p></article>'

async function extract(t, chunks, status = 200) {
  const key = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'local-test-only'
  t.after(() => {
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
  })
  let reads = 0
  let cancelled = false
  const body = new ReadableStream({
    pull(controller) {
      if (reads === chunks.length) return controller.close()
      const chunk = chunks[reads++]
      if (chunk instanceof Error) return controller.error(chunk)
      controller.enqueue(chunk)
    },
    cancel() { cancelled = true },
  }, { highWaterMark: 0 })
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    const response = new Response(body, { status, headers: { 'content-type': 'text/html' } })
    return Object.defineProperty(response, 'url', { value: url })
  })
  const reply = await handler({ headers: {}, method: 'POST', body: { task: 'extract', url } },
    { setHeader() {}, status() { return this }, json(data) { return data } })
  assert.equal(fetch.mock.callCount(), 1)
  return { reads, cancelled, reply }
}

test('stops at the page character budget without reading the remaining stream', async t => {
  const tail = new Error('The tail should stay unread')
  const first = Buffer.from(html)
  const second = Buffer.alloc(2_500_000 - first.length, 32)
  const { reads, cancelled, reply } = await extract(t, [first, second, tail])
  assert.equal(reads, 2)
  assert.equal(cancelled, true)
  assert.equal(reply.result.text, sentence)
})

test('decodes a UTF-8 character split across chunks', async t => {
  const bytes = Buffer.from('<title>Bibliothèque</title>' + html)
  const seam = bytes.indexOf('è') + 1
  const { reply } = await extract(t, [bytes.subarray(0, seam), bytes.subarray(seam)])
  assert.equal(reply.result.title, 'Bibliothèque')
  assert.equal(reply.result.text, sentence)
})

test('ignores markup beyond the limit in a single oversized chunk', async t => {
  const page = html.padEnd(2_500_000, ' ') + '<article><p>This extra paragraph must be outside the preview.</p></article>'
  const { reply, cancelled } = await extract(t, [Buffer.from(page)])
  assert.equal(cancelled, true)
  assert.equal(reply.result.text, sentence)
})

test('cancels an unsuccessful response without reading its body', async t => {
  const { reply, reads, cancelled } = await extract(t, [Buffer.from(html)], 404)
  assert.equal(reads, 0)
  assert.equal(cancelled, true)
  assert.match(reply.reason, /404/)
})

test('reports an interrupted read instead of filing a partial article', async t => {
  const { reply } = await extract(t, [Buffer.from(html), new Error('interrupted')])
  assert.equal(reply.ok, false)
  assert.match(reply.reason, /reach that page/)
})
