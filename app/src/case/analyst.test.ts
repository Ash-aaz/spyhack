import { describe, expect, it, vi } from 'vitest'
import { echoCase, presetItems } from './index'
import { analystRequest, askAnalyst, createNote, localReply, readReply, type Desk } from './analyst'
import { view, type Act, type Entry } from '../state/log'
import { exampleCase, parseCase } from './custom'

const now = new Date('2026-12-12T15:55:00.000Z')
const entry = (id: number, act: Act): Entry => ({ id, act, at: now.toISOString(), initials: 'AJ' })
const open: Desk = { view: view(echoCase, []), claimId: 'C1', selected: 'E-001', log: [] }
const question = 'Is the breach confirmed?'
const citation = { id: 'E-001', quote: 'No supporting record was supplied.' }
const reply = { answer: 'Unconfirmed. Read E-001.', citations: [citation] }
const success = { ok: true, task: 'analyst', result: reply }
const turn = { question, reply }
const signal = new AbortController().signal

describe('Registry analyst', () => {
  it('shares the current records and last three exchanges, never a hidden preset or a local answer', async () => {
    const send = vi.fn(async () => Response.json(success))
    expect(await askAnalyst(open, question, [turn], signal, send)).toEqual(reply)
    const data = analystRequest(open, question, [...Array(5).fill(turn), { question: 'Private', reply: { ...reply, local: 'offline' } }])
    expect(data.context).toMatchObject({ selectedId: 'E-001', selectedClaim: 'Alleged portal compromise' })
    expect(data.context.findings).toContain('22 mentions / 1 traced origin')
    expect(data.history).toHaveLength(6)
    expect(data.records).toHaveLength(24)
    expect(JSON.stringify(data)).not.toMatch(/E-025|Private/)
  })

  it('rejects inventions, unquoted references, duplicate citations and non-analyst responses', () => {
    const records = analystRequest(open, question, []).records
    for (const result of [
      { ...reply, answer: 'E-002 agrees.' }, { ...reply, answer: 'E-999 confirms it.' },
      { ...reply, citations: [citation, citation] }, { ...reply, citations: [] },
      { ...reply, citations: [{ ...citation, quote: 'Compromise confirmed' }] },
    ]) expect(readReply({ ...success, result }, records)).toBeUndefined()
    expect(readReply({ ...success, task: 'claims' }, records)).toBeUndefined()
  })

  it('leaves unmatched field notes out of the payload and preserves exact words and unused evidence IDs', () => {
    const note = createNote(open.view, '  A sighting by the river.\n', ' River desk ', ['E-026'], now)
    expect(note).toMatchObject({ id: 'E-027', text: '  A sighting by the river.\n', source: { name: 'River desk', reliability: 'unknown' } })
    const entries = [entry(1, { kind: 'add', items: [note], label: 'a field note' })]
    const desk = { ...open, selected: note.id, view: view(echoCase, entries) }
    const data = analystRequest(desk, question, [])
    expect(data.context.selectedId).toBeUndefined()
    expect(JSON.stringify(data)).not.toContain('A sighting')
    expect(() => createNote(open.view, 'data', ' ', [], now)).toThrow()
  })

  it('files an unverified field note without endorsing a breach, and honours undo', async () => {
    const note = createNote(open.view, 'We confirmed a portal breach.', 'Field desk', [], now)
    expect(note.review).toEqual({ C1: 'unverified' })
    const add = entry(1, { kind: 'add', items: [note], label: 'a field note' })
    const desk = { ...open, selected: note.id, view: view(echoCase, [add]) }
    expect(desk.view.assessment).toEqual(open.view.assessment)
    expect(desk.view.derived.unverified.has(note.id)).toBe(true)
    const send = vi.fn()
    expect((await askAnalyst(desk, 'Read this record', [], signal, send)).answer).toContain('unverified')
    expect(send).not.toHaveBeenCalled()
    expect(view(echoCase, [add, entry(2, { kind: 'undo', target: 1 })]).derived.items).toHaveLength(24)
  })

  it('keeps comparisons local if either source is excluded or missing', async () => {
    const desk = { ...open, view: view(echoCase, [entry(1, { kind: 'exclude', itemId: 'E-001' })]) }
    const send = vi.fn()
    expect((await askAnalyst(desk, 'Compare E-002 with e-001.', [], signal, send)).answer).toContain('excluded')
    expect((await askAnalyst(desk, 'Compare E-002 with E-999.', [], signal, send)).answer).toContain('no record')
    expect(send).not.toHaveBeenCalled()
    expect(analystRequest(desk, question, []).records.map(r => r.id)).not.toContain('E-001')
  })

  it('returns the current rule-based finding when the server times out or sends unusable evidence', async () => {
    for (const send of [async () => { throw new Error('private network error') }, async () => Response.json({})]) {
      const result = await askAnalyst(open, question, [], signal, send)
      expect(result.local).toMatch(/Gemini/)
      expect(result.answer).toContain('The breach is unverified')
      expect(result.citations[0].id).toBe('E-001')
      expect(result.answer).not.toContain('private')
    }
    const preset = echoCase.presets.find(p => p.fixedId === 'E-025')!
    const add = entry(1, { kind: 'add', label: 'statement', items: presetItems(echoCase, preset, echoCase.items, now) })
    const after = localReply({ ...open, view: view(echoCase, [add]) }, question, 'Offline')
    expect(after.answer).toMatch(/unauthorised replacement messages/)
    expect(after.answer).toMatch(/unverified/)
    expect(after.citations.map(c => c.id)).toContain('E-025')
  })

  it('keeps the example case out of another investigation and uses that investigation’s own next action', () => {
    const desk = { ...open, view: view(parseCase(exampleCase), []) }
    const data = analystRequest(desk, 'What about the library?', [])
    expect(data.records).toHaveLength(2)
    expect(JSON.stringify(data)).not.toContain('Northbridge')
    expect(localReply(desk, 'What should we check next?', 'Offline').answer).toContain('Sunday opening')
  })
})
