// Runs the corpus through the rules AND the live "Check named sources on the web" endpoint, exactly as the app does:
// payload from verifyPayload(), request through callModel(), outcome from decide() (src/engine/decision.ts, imported, not copied).
// Usage: npm run evaluate:web            (calls the live endpoint, one request at a time)
//        npm run evaluate:web -- --offline   (re-scores the saved replies, no network)
// Never tune anything after seeing results: report them as they are.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyseStory } from '../src/engine/analyse.ts'
import { decide, verifyPayload } from '../src/engine/decision.ts'
import type { Verification } from '../src/engine/decision.ts'
import type { Standing } from '../src/engine/types.ts'
import { callModel } from '../src/lib/model.ts'
import type { VerifyResult } from '../src/lib/model.ts'

const ENDPOINT = 'https://spyhack-liart.vercel.app'
const GAP_MS = 5_000
const RETRY_MS = 20_000
const TIMEOUT_MS = 30_000
const offline = process.argv.includes('--offline')

interface Entry { id: string; label: 'real' | 'fake'; source: string; url: string; text: string; hard: boolean }
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, '..', 'docs', 'evaluation', 'check-web')
const repliesPath = join(outDir, 'replies.json')
const corpus = JSON.parse(readFileSync(join(root, 'corpus', 'corpus.json'), 'utf8')) as Entry[]
const passesStanding = (s: Standing) => s === 'Corroborated in the text' || s === 'Single named source'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Saved = { payload: unknown; attempts: { ok: boolean; reason?: string; model?: string; result?: VerifyResult; at: string }[] }
const saved: Record<string, Saved> = offline && existsSync(repliesPath) ? JSON.parse(readFileSync(repliesPath, 'utf8')).replies : {}
const prefixed = (u: string, init?: RequestInit) => fetch(ENDPOINT + u, init)
const quota = (r?: string) => /quota|rate.?limit|429|too many|exhaust/i.test(r ?? '')

interface Row {
  id: string; label: 'real' | 'fake'; hard: boolean
  standing: Standing; rulesPass: boolean
  rulesDecision: string // decide(story, undefined): what the app says with no web check
  namedSources: string[]
  call: 'no call' | 'ok' | 'failed' | 'not measured'
  sourceStatuses: { name: string; status: string }[]
  claimStatus: string | null
  webDecision: string | null // outcome with the web check, null if no call was made or it did not succeed
  finalDecision: string // webDecision, or rulesDecision when no web result exists
  finalPass: boolean
}

const rows: Row[] = []
let stopped = false
let first = true
for (const e of corpus) {
  const story = analyseStory([{ id: 'R-001', source: e.source || '[source not given]', url: e.url || '', text: e.text }], new Set(), {})
  const payload = verifyPayload(story)
  const rulesDecision = decide(story, undefined).outcome
  const named = payload?.sources ?? []
  const row: Row = {
    id: e.id, label: e.label, hard: e.hard, standing: story.standing, rulesPass: passesStanding(story.standing), rulesDecision,
    namedSources: named.map((s) => s.name), call: 'no call', sourceStatuses: [], claimStatus: null, webDecision: null,
    finalDecision: rulesDecision, finalPass: rulesDecision === 'repeat',
  }
  rows.push(row)
  if (!payload || named.length === 0) continue
  if (!offline) {
    if (stopped) { row.call = 'not measured'; continue }
    const s: Saved = { payload, attempts: [] }
    saved[e.id] = s
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!first) await sleep(attempt === 0 ? GAP_MS : RETRY_MS)
      first = false
      const reply = await callModel<VerifyResult>(payload, prefixed, TIMEOUT_MS)
      s.attempts.push(reply.ok ? { ok: true, model: reply.model, result: reply.result, at: new Date().toISOString() } : { ok: false, reason: reply.reason, at: new Date().toISOString() })
      console.log(`${e.id} attempt ${attempt + 1}: ${reply.ok ? 'ok' : 'FAILED ' + reply.reason}`)
      if (reply.ok) break
      if (quota(reply.reason)) { stopped = true; break }
    }
    writeFileSync(repliesPath, JSON.stringify({ endpoint: ENDPOINT + '/api/model/', replies: saved }, null, 2) + '\n')
    if (stopped) { row.call = 'failed'; console.log('Endpoint looks like it is refusing (quota). Stopping; the remaining items are not measured.'); continue }
  }
  const rec = saved[e.id]
  const good = rec?.attempts.find((a) => a.ok)
  if (!rec) { row.call = 'not measured'; continue }
  if (!good) { row.call = 'failed'; continue }
  row.call = 'ok'
  // Same normalisation the app applies in WebCheck (Reading.tsx) before logging the result.
  const r = good.result!
  const result: VerifyResult = { sources: Array.isArray(r.sources) ? r.sources : [], claim: r.claim ?? { status: 'not_found', evidence: '', links: [] } }
  const v: Verification = { reportId: 'R-001', claim: payload.claim, model: good.model ?? '', result, at: good.at, initials: '' }
  row.sourceStatuses = result.sources.map((s) => ({ name: s.name, status: s.status }))
  row.claimStatus = result.claim.status
  row.webDecision = decide(story, v).outcome
  row.finalDecision = row.webDecision
  row.finalPass = row.webDecision === 'repeat'
}

// ---- summary ----
const tally = (rs: Row[], pass: (r: Row) => boolean) => ({
  fakeFlagged: rs.filter((r) => r.label === 'fake' && !pass(r)).length, fakePassed: rs.filter((r) => r.label === 'fake' && pass(r)).length,
  realFlagged: rs.filter((r) => r.label === 'real' && !pass(r)).length, realPassed: rs.filter((r) => r.label === 'real' && pass(r)).length,
})
const views: [string, Row[]][] = [['all', rows], ['hard', rows.filter((r) => r.hard)], ['not hard', rows.filter((r) => !r.hard)]]
const summary: Record<string, unknown> = {}
for (const [name, rs] of views) {
  const t = { rulesStanding: tally(rs, (r) => r.rulesPass), rulesDecision: tally(rs, (r) => r.rulesDecision === 'repeat'), withWeb: tally(rs, (r) => r.finalPass) }
  summary[name] = t
  console.log(`\n${name} (${rs.length} items)         fakeFlag fakePass realFlag realPass`)
  for (const [k, c] of Object.entries(t)) console.log(`  ${k.padEnd(16)} ${[c.fakeFlagged, c.fakePassed, c.realFlagged, c.realPassed].map((n) => String(n).padStart(8)).join(' ')}`)
}
const calls = rows.filter((r) => r.call !== 'no call')
const counts = { itemsWithNamedSources: calls.length, ok: rows.filter((r) => r.call === 'ok').length, failed: rows.filter((r) => r.call === 'failed').length, notMeasured: rows.filter((r) => r.call === 'not measured').length, noCall: rows.filter((r) => r.call === 'no call').length }
const requests = Object.values(saved).reduce((n, s) => n + s.attempts.length, 0)
console.log('\nItems:', counts, 'HTTP requests made:', requests)
console.log('\nItems where the final decision differs from the rules standing result (pass/flag), or from the decision without the web check:')
for (const r of rows) {
  if (r.finalPass !== r.rulesPass || r.finalDecision !== r.rulesDecision)
    console.log(`  ${r.id} ${r.label}${r.hard ? ' hard' : ''} standing="${r.standing}" noWeb=${r.rulesDecision} web=${r.webDecision} claim=${r.claimStatus} sources=${r.sourceStatuses.map((s) => `${s.name}:${s.status}`).join('; ')}`)
}
if (!offline) writeFileSync(join(outDir, 'results.json'), JSON.stringify({ date: new Date().toISOString(), counts, requests, summary, rows }, null, 2) + '\n')
else console.log('\n(offline: results.json not rewritten)')
