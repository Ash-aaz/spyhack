// Run with node --test scripts/response-model.test.mjs. No provider calls.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler from '../api/model.js'

const records = [
  { id: 'R-001', text: 'Podałem hasło w formularzu.', source: 'PRIVATE FIELD' },
  { id: 'R-002', text: 'The same form asked for details.' },
]
const body = { task: 'response', records, focusIds: ['R-001'] }
const link = { from: 'R-001', to: 'R-002', quote_from: 'w formularzu', quote_to: 'same form', reason: 'Similar context' }
const urgency = { id: 'R-001', quote: 'Podałem hasło', level: 'Immediate', reason: 'Reported disclosure' }
const warning = { id: 'R-001', quote: 'w formularzu', text: 'Check the form with the service desk.' }

async function request(t, input, result) {
  const saved = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'local-fixture-only'
  t.after(() => {
    if (saved === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = saved
  })
  const fetch = t.mock.method(globalThis, 'fetch', async (_, request) => {
    const { input, tools } = JSON.parse(request.body)
    assert.doesNotMatch(input, /PRIVATE FIELD/)
    assert.equal(tools, undefined)
    return Response.json({ outputs: [{ text: JSON.stringify(result) }] })
  })
  let status
  const res = { setHeader() {}, status(code) { status = code; return this }, json(data) { return data } }
  const answer = await handler({ headers: {}, method: 'POST', body: input }, res)
  return { status, answer, calls: fetch.mock.callCount() }
}

test('keeps only supported cross-file pairs and selected-file suggestions', async t => {
  const links = [link, null, { ...link, to: link.from }, { ...link, quote_to: 'invented' }]
  const { status, answer, calls } = await request(t, body, { links, warning, urgency })
  assert.equal(status, 200)
  assert.equal(calls, 1)
  assert.deepEqual(answer.result, { links: [link], warning, urgency })
})

test('drops an ungrounded judgement and a warning from another file', async t => {
  const { answer } = await request(t, body, {
    urgency: { ...urgency, quote: 'words never reported' },
    warning: { ...warning, id: 'R-002', quote: 'same form' },
  })
  assert.deepEqual(answer.result, { links: [], urgency: null, warning: null })
})

test('rejects an unknown file before any call', async t => {
  const { status, calls } = await request(t, { ...body, focusIds: ['R-003'] }, {})
  assert.equal(status, 400)
  assert.equal(calls, 0)
})
