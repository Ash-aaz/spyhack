import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import handler from '../api/model.js'

test('the Response PDF extracts exactly the twelve plain reports without contacting a model', async t => {
  const old = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'local-test-only'
  t.after(() => {
    if (old === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = old
  })
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected network request') })
  const fixture = name => new URL('../test/response/' + name, import.meta.url)
  const data = readFileSync(fixture('tidewater-reports.pdf'), 'base64')
  const text = readFileSync(fixture('tidewater-reports-plain.txt'), 'utf8').trim().replaceAll('\r\n', '\n')
  const body = { task: 'extract', media: { mime_type: 'application/pdf', data } }
  const reply = await handler({ headers: {}, method: 'POST', body },
    { setHeader() {}, status() { return this }, json(value) { return value } })
  assert.equal(fetch.mock.callCount(), 0)
  assert.equal(reply.ok, true, reply.reason)
  assert.equal(reply.result.text.split('\n\n').length, 12)
  assert.equal(reply.result.text, text)
})
