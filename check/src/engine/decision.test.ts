import { describe, expect, it } from 'vitest'
import { derive, view, type Entry } from '../state/log.ts'
import { focusStory } from './analyse.ts'
import { applyVerification, decide, resultFor, verifyPayload } from './decision.ts'
import type { VerifyResult } from '../lib/model.ts'

const text = 'The Harbour Road bridge will close on Monday, Ruth Adeyemi of Northbridge City Council said. Tom Hale, a spokesperson for the Northbridge Bus Company, said buses would be diverted.'
const file: Entry = { id: 1, at: '2026-12-12T15:00:00Z', initials: 'AJ', act: { kind: 'file', reports: [{ id: 'R-001', source: 'Courier', url: '', text }], label: 'test' } }
const result = (b: VerifyResult['sources'][number]['status'], claim: VerifyResult['claim']['status'] = 'supported'): VerifyResult => ({
  sources: [
    { name: 'Ruth Adeyemi', status: 'found', evidence: 'The council notice quotes her.', links: [{ url: 'https://council.example/n', title: 'Notice' }] },
    { name: 'Tom Hale', status: b, evidence: '', links: [] },
  ],
  claim: { status: claim, evidence: 'A council page lists the closure.', links: [] },
})
const verify = (r: VerifyResult): Entry => ({ id: 2, at: '2026-12-12T15:01:00Z', initials: 'AJ', act: { kind: 'verify', reportId: 'R-001', claim: 'x', model: 'gemini-test', result: r } })
const read = (entries: Entry[]) => {
  const v = view(entries)
  const focus = focusStory(v.story, 'R-001', v.derived.remarks)!
  const ver = v.derived.verifications['R-001']
  return { focus, ver, checked: applyVerification(focus, ver), decision: decide(focus, ver) }
}

describe('web check through the model', () => {
  it('builds the payload from the main claim and named sources', () => {
    const p = verifyPayload(read([file]).focus)!
    expect(p.claim).toContain('Harbour Road bridge')
    expect(p.sources.map((s) => s.name)).toEqual(['Ruth Adeyemi', 'Tom Hale'])
  })
  it('attaches each result to the right source', () => {
    const { ver } = read([file, verify(result('not_found'))])
    expect(resultFor(ver, 'Ruth Adeyemi')?.status).toBe('found')
    expect(resultFor(ver, 'Hale')?.status).toBe('not_found')
  })
  it('lowers the handling and holds when a source is not found, and says why', () => {
    const before = read([file])
    expect(before.decision.outcome).toBe('repeat')
    const after = read([file, verify(result('not_found'))])
    expect(after.checked.handlingLowered).toBe(true)
    expect(after.checked.handling).toContain('hold')
    expect(after.checked.modelReasons[0]).toBe("We searched news headlines and Wikipedia for the 2 named sources and found 1 reported saying this, and couldn't find Tom Hale at all.")
    expect(after.decision.outcome).toBe('hold')
    expect(after.checked.standing).toBe(before.focus.standing)
  })
  it('rebuts only when the claim comes back disputed', () => {
    expect(read([file, verify(result('found', 'disputed'))]).decision.outcome).toBe('rebut')
    expect(read([file, verify(result('found', 'not_found'))]).decision.outcome).toBe('repeat')
  })
  it('undo removes the results', () => {
    const undo: Entry = { id: 3, at: '2026-12-12T15:02:00Z', initials: 'AJ', act: { kind: 'undo', target: 2 } }
    expect(derive([file, verify(result('found')), undo]).verifications).toEqual({})
    expect(read([file, verify(result('not_found')), undo]).decision.outcome).toBe('repeat')
  })
  it('never changes a rule mark', () => {
    const cls = (es: Entry[]) => read(es).focus.reports[0].readings.map((r) => `${r.claim}:${r.cls}:${r.hit?.match}`)
    expect(cls([file, verify(result('different', 'disputed'))])).toEqual(cls([file]))
  })
})
