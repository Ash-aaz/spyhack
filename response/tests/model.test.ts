import { expect, it } from 'vitest'
import { apply, start } from '../src/desk'
import { readSuggestions, reviewInput } from '../src/model'
import { blank, makeReport } from '../src/records'
import { warningCopy } from '../src/warning'

const now = new Date(0)
const first = makeReport({ ...blank, sender: 'private@team.example', text: 'Podałem hasło w formularzu.' }, 1, now)
const other = makeReport({ ...blank, text: 'A form asked for a password.' }, 2, now)
const desk = apply(start([first, other]), { kind: 'select', id: 'C-001' }, now)
const [file] = desk.files
const urgency = { id: first.id, quote: 'Podałem hasło', level: 'Immediate', reason: 'Reported disclosure.' }
const warning = { id: first.id, quote: 'w formularzu', text: 'Check with the service desk.' }
const link = { from: first.id, to: other.id, quote_from: 'w formularzu', quote_to: 'A form' }
const read = (result: object) => readSuggestions({ task: 'response', ok: true, result }, file, desk.files)

it('sends only IDs and exact text and prioritises the selected file within the service limit', () => {
  const extra = Array.from({ length: 90 }, (_, i) => ({ ...other, id: 'R-' + (100 + i) }))
  const input = reviewInput(file, [{ id: 'C-099', reports: extra }, file])
  expect(input.records).toHaveLength(80)
  expect(input.records[0]).toEqual({ id: first.id, text: first.text })
  expect(input.focusIds).toEqual([first.id])
  expect(JSON.stringify(input)).not.toContain(first.sender)
})

it('checks both sides even when the provider reverses or repeats a suggested link', () => {
  const reverse = { from: link.to, to: link.from, quote_from: link.quote_to, quote_to: link.quote_from }
  const result = read({ links: [reverse, link], urgency, warning })
  expect(result.urgency?.level).toBe('Immediate')
  expect(result.warning?.text).toBe(warning.text)
  expect(result.links).toHaveLength(1)
  expect(result.links[0].here.report.id).toBe(first.id)
  expect(desk.log).toEqual([])
})

it('discards foreign citations, unsupported words, addresses and instructions passed as actions', () => {
  const result = read({
    links: [null, { ...link, to: first.id }, { ...link, quote_from: 'invented' }, { ...link, to: 'R-999' }],
    urgency: { ...urgency, id: other.id, quote: 'A form' }, warning: { ...warning, text: 'Visit example.org' },
    action: 'approve',
  })
  expect(result).toEqual({ links: [] })
  expect(read({ links: [], urgency: { ...urgency, level: 'Arbitrary' } }).urgency).toBeUndefined()
  expect(read({ links: [], warning: { ...warning, text: 'Read R-002.' } }).warning).toBeUndefined()
  expect(() => readSuggestions(null, file, desk.files)).toThrow()
  expect(desk.log).toEqual([])
})

it('retains machine provenance, requires independent approval and allows edits and undo', () => {
  const adopt = { kind: 'adopt', reportId: first.id, text: warning.text, quote: warning.quote } as const
  expect(() => apply(desk, { ...adopt, quote: 'invented' }, now)).toThrow()
  const approved = apply(desk, { kind: 'approve' }, now)
  const adopted = apply(approved, adopt, now)
  expect(adopted.files[0].approved).toBeUndefined()
  expect(warningCopy(adopted.files[0])).toContain('Gemini draft / R-001')
  expect(apply(adopted, { kind: 'undo' }, now).files[0]).toEqual(approved.files[0])
  expect(apply(adopted, { kind: 'edit', text: 'Check the notice.' }, now).files[0].modelSource).toBeUndefined()
})
