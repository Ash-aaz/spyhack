import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import handler from '../api/model.js'

const fixtures = [
  ['registry', 'brindle-market', 'brindle-market-paste.txt', 4],
  ['response', 'tidewater-reports', 'tidewater-reports-plain.txt', 12],
]

for (const [desk, file, plain, count] of fixtures) {
  test(desk + ' PDF extracts the exact plain reports without contacting a model', async t => {
    const old = process.env.GEMINI_API_KEY
    process.env.GEMINI_API_KEY = 'local-test-only'
    t.after(() => {
      if (old === undefined) delete process.env.GEMINI_API_KEY
      else process.env.GEMINI_API_KEY = old
    })
    const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected network request') })
    const fixture = name => new URL('../test/' + desk + '/' + name, import.meta.url)
    const data = readFileSync(fixture(file + '.pdf'), 'base64')
    const text = readFileSync(fixture(plain), 'utf8').trim().replaceAll('\r\n', '\n')
    const body = { task: 'extract', media: { mime_type: 'application/pdf', data } }
    const reply = await handler({ headers: {}, method: 'POST', body },
      { setHeader() {}, status() { return this }, json(value) { return value } })
    assert.equal(fetch.mock.callCount(), 0)
    assert.equal(reply.ok, true, reply.reason)
    assert.equal(reply.result.text.split('\n\n').length, count)
    assert.equal(reply.result.text, text)
  })
}
