// Additional checks for the shared endpoint alongside pdf-fixtures.test.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import handler from '../api/model.js'

const fixture = path => readFileSync(new URL('../test/' + path, import.meta.url))

async function extract(t, path) {
  const before = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'fixture-only'
  t.after(() => {
    if (before === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = before
  })
  const spy = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected network request') })
  const media = { mime_type: 'application/pdf', data: fixture(path).toString('base64') }
  let status
  const res = { setHeader() {}, status(code) { status = code; return this }, json(body) { return body } }
  const answer = await handler({ method: 'POST', headers: {}, body: { task: 'extract', media } }, res)
  assert.equal(spy.mock.callCount(), 0)
  return { status, answer }
}

test('Check reads the notice text without calling Gemini', async t => {
  const { status, answer } = await extract(t, 'check/college-car-park-notice.pdf')
  assert.equal(status, 200, answer.reason)
  assert.match(answer.result.text, /car park/i)
  assert.match(answer.model, /^none/)
})

test('a renamed text file is refused as a PDF', async t => {
  const { status, answer } = await extract(t, 'registry/brindle-market-paste.txt')
  assert.equal(status, 400)
  assert.match(answer.reason, /not a PDF/)
})
