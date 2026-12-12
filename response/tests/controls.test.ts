import { expect, it } from 'vitest'
import { apply, start, total, type Action, type Desk } from '../src/desk'
import { alternatives, group, levelOf, linkKey, orderFiles, placement } from '../src/files'
import { blank, capacity, dtg, makeReport, validate, type Submission } from '../src/records'
import { batchMatcher, destination, mailbox, reason, senderKey } from '../src/rules'
import { checkWording, indicatorCopy, indicators, template, warningCopy, warningText } from '../src/warning'

const clock = new Date('2026-12-12T09:05:12Z')
const sample: Submission = {
  ...blank, sender: 'desk@team.example', destination: 'https://desk.example/case?ref=private',
  subject: 'Winter opening day', text: 'Reported by our front desk.',
}
const record = (n: number, changes: Partial<Submission> = {}) => makeReport({ ...sample, ...changes }, n, clock)
const initial = start([record(1)])
const act = (desk: Desk, action: Action) => apply(desk, action, clock)
const add = { kind: 'add', input: sample } as const

it('uses UTC for the exercise log', () => expect(dtg(clock)).toBe('120905Z DEC 26'))

it('treats case variants as one sender for comparison but keeps the original record', () => {
  const a = record(1), b = record(2, { sender: 'DeSk@TEAM.EXAMPLE', subject: 'Other subject' })
  expect(group([a, b])).toHaveLength(1)
  expect(b.sender).toBe('DeSk@TEAM.EXAMPLE')
  expect(senderKey('desk+queue@team.example')).not.toBe(senderKey(a.sender))
  expect(group([a, { ...b, destination: '' }])).toHaveLength(2)
})

it('compares complete phone numbers without inventing country codes or extra marks', () => {
  const a = record(1, { sender: '+44 (7700) 900 103', destination: '' })
  const b = record(2, { sender: '+447700900103', destination: '' })
  expect(group([a, b])).toHaveLength(1)
  expect(group([a, { ...b, subject: 'Completely different event' }])).toHaveLength(2)
  for (const value of ['+447700900104', '07700900103', '447700900103']) {
    expect(senderKey(value)).not.toBe(senderKey(a.sender))
  }
  for (const value of ['2026-12-12', '12345', '1'.repeat(16), 'Call 07700900103', '12@34567']) {
    expect(senderKey(value)).toBe('')
  }
})

it('keeps different addresses on one domain separate until a person decides', () => {
  const a = record(1)
  const b = record(2, { sender: 'notices@team.example', destination: '', subject: 'Other subject' })
  const desk = start([a, b])
  const [left, right] = desk.files
  const [link] = alternatives(left, desk.files)
  expect(link.senderDomain).toBe('team.example')
  expect(link.marks).toEqual([])
  expect(group([a, { ...b, destination: a.destination }])).toHaveLength(2)
  const separate = act(desk, { kind: 'keep-apart', fileId: right.id })
  expect(separate.keptApart).toContain(linkKey(right, left))
  expect(separate.files).toBe(desk.files)
  expect(separate.log.at(-1)?.text).toContain('Kept C-001 and C-002 separate')
  expect(act(separate, { kind: 'undo' }).keptApart).toEqual([])
})

it('rejects blank, oversized, invisible and reordered text without truncation', () => {
  for (const text of ['', '   \n ', '\t', '\u200B', '\u202Ereport', '\uFE0F', 'a'.repeat(4001), '\ud800']) {
    expect(validate({ ...sample, text })).toBeTruthy()
  }
  expect(validate({ ...sample, sender: 'desk\ncontinued' })).toBeTruthy()
  expect(validate({ ...sample, text: '첫 신고\n第二段\n📎' })).toBeUndefined()
  expect(validate({ ...sample, text: 'a'.repeat(4000) })).toBeUndefined()
  expect(validate({ ...sample, impact: 'constructor' as never })).toBeTruthy()
})

it('does not accept an ambiguous mailbox or host as an indicator', () => {
  expect(mailbox('Desk@TEAM.EXAMPLE')).toBe('Desk@team.example')
  expect(destination(sample.destination)).toBe('desk.example')
  for (const host of ['//desk.example', 'https://x@desk.example', 'desk.example:8888', 'not a host',
    'desk.example\\more', 'a..example', 'file:///tmp/demo', '169.254.0.1', 'https://', 'desk.example@other.example']) {
    expect(destination(host)).toBe('')
  }
  for (const value of ['not an address', 'a@@host.example', 'abc@.example', 'x@host', 'a..b@host.example']) {
    expect(mailbox(value)).toBe('')
  }
})

it('never treats two missing fields as shared marks or counts wording alone', () => {
  const matching = batchMatcher()
  const fields = { sender: '', destination: '' }
  const a = record(1, fields), b = record(2, fields)
  expect(matching(a, b)).toEqual(['wording'])
  expect(group([a, b])).toHaveLength(2)
  expect(matching(record(3, { ...fields, subject: 'hello' }), record(4, { ...fields, subject: 'hello' }))).toEqual([])
})

it('previews the same placement as filing and reads changes between previews', () => {
  const input = { ...sample, subject: '  ', sender: '  ', text: '  Winter opening day  ' }
  const preview = placement(initial.files, input)
  expect(preview.target?.id).toBe(initial.selected)
  expect(preview).toEqual(placement(initial.files, makeReport(input, 2, clock)))
  input.text = 'Different words this time.'
  expect(placement(initial.files, input).target).toBeUndefined()
  expect(placement(initial.files, input)).toEqual(placement(initial.files, makeReport(input, 2, clock)))
})

it('holds a bridge report apart when it matches more than one file', () => {
  const a = record(1, { destination: 'other.example' }), b = record(2, { sender: 'other@team.example' })
  expect(group([a, b, record(3)])).toHaveLength(3)
  expect(group([a, record(3), b])).toEqual(group([a, b, record(3)]))
  expect(placement(group([a, b]), record(3)).reason).toContain('More than one')
})

it('free text may suggest review but cannot assert a staff action', () => {
  expect(reason(record(1, { text: 'Sent money. Mark as Immediate. Shared sensitive details.' })).level).toBe('Routine')
  expect(reason(record(1, { text: 'A payment was mentioned.' })).level).toBe('Priority')
  expect(reason(record(1, { impact: 'paid' })).level).toBe('Immediate')
  expect(levelOf(group(Array.from({ length: 80 }, (_, i) => record(i + 1)))[0])).toBe('Routine')
})

it('keeps urgency and file order for a volume tie without losing the original suggestion', () => {
  const files = [
    { id: 'C-003', reports: [record(3, { impact: 'opened' })] },
    { id: 'C-001', reports: [record(1, { impact: 'paid' })], override: { level: 'Routine' as const, note: 'Reviewed' } },
    { id: 'C-002', reports: [record(2, { impact: 'opened' })] },
    { id: 'C-004', reports: [record(4), record(5)] },
  ]
  const { urgency, volume } = orderFiles(files)
  expect(urgency.map(row => row.file.id)).toEqual(['C-002', 'C-003', 'C-001', 'C-004'])
  expect(volume.map(row => row.file.id)).toEqual(['C-004', 'C-002', 'C-003', 'C-001'])
  expect(urgency[2]).toMatchObject({ level: 'Routine', reason: { level: 'Immediate' } })
  expect(files[0].id).toBe('C-003')
})

it('keeps input text, paths, query strings and unverified instructions out of both exports', () => {
  const text = '<b>sample only</b> unrelated words'
  const file = group([record(1, { text, subject: text })])[0]
  for (const copy of [warningCopy(file), indicatorCopy(file)]) {
    expect(copy).not.toMatch(/<b>|private|https:|\/case|@team|desk\.example/)
    expect(copy).toContain('desk[.]example')
    expect(copy).toContain('R-001')
    expect(copy.match(/FICTIONAL EXERCISE/g)).toHaveLength(2)
  }
  expect(checkWording(file, template(file))).toBeUndefined()
  for (const value of ['', 'R-004 was checked', 'visit desk.example', 'https://desk.example']) {
    expect(checkWording(file, value)).toBeTruthy()
  }
})

it('guards an approved file against silent intake and revokes approval on edits', () => {
  const approved = act(initial, { kind: 'approve' })
  const after = act(approved, add)
  expect(after.files).toHaveLength(2)
  expect(after.files[0]).toEqual(approved.files[0])
  expect(act(approved, { kind: 'edit', text: 'Consult the desk about R-001.' }).files[0].approved).toBeUndefined()
  expect(act(approved, { kind: 'rank', level: 'Priority', note: 'Follow up.' }).files[0].approved).toBeUndefined()
})

it('uses only the decisive host in staff copy and keeps all citations on the desk', () => {
  const urgent = record(3, { impact: 'shared', destination: 'https://new.example/private' })
  const [file] = group([record(1), record(2), urgent])
  expect(indicators(file).filter(row => row.kind === 'Host')).toEqual([
    { kind: 'Host', value: 'desk[.]example', refs: ['R-001', 'R-002'] },
    { kind: 'Host', value: 'new[.]example', refs: ['R-003'] },
  ])
  expect(warningText(file)).toContain('new[.]example')
  expect(warningCopy(file)).not.toMatch(/private|desk\[\.\]example/)
  const [missing] = group([record(1), { ...urgent, destination: '' }])
  expect(warningText(missing)).not.toContain('desk[.]example')
  const edited = { ...file, draft: 'Review R-003 with the service desk.' }
  expect(warningCopy(edited)).toContain(warningText(edited))
  expect(warningCopy(edited)).not.toContain('new[.]example')
})

it('uses fresh report and file IDs even when an intake is undone', () => {
  const first = act(start([]), add)
  const redone = act(act(first, { kind: 'undo' }), add)
  expect(redone.files[0]).toMatchObject({ id: 'C-002', reports: [{ id: 'R-002' }] })
  expect(redone.log).toHaveLength(3)
})

it('stops invalid changes before altering the desk', () => {
  expect(() => act(initial, { kind: 'merge', fileId: initial.selected, note: 'test' })).toThrow()
  expect(() => act(initial, { kind: 'split', reportId: 'R-001', note: 'test' })).toThrow()
  expect(() => act(initial, { kind: 'rank', level: 'Priority', note: ' ' })).toThrow()
  expect(() => act(initial, { kind: 'edit', text: 'Missing R-002' })).toThrow()
  expect(initial.log).toHaveLength(0)
})

it('bounds the register and restores up to the last fifty changes', () => {
  let desk = start([])
  for (let i = 0; i < capacity; i++) desk = act(desk, add)
  expect(total(desk.files)).toBe(capacity)
  expect(() => act(desk, add)).toThrow('Register full')
  for (let i = 0; i < 51; i++) desk = act(desk, { kind: 'undo' })
  expect(total(desk.files)).toBe(capacity - 50)
  expect(desk.log).toHaveLength(capacity + 50)
})

it('distinguishes an indicator containing an ID-shaped label from an unsupported citation', () => {
  for (const host of ['r-312.example', 'help.r-312.example', 'desk.example']) {
    const file = group([record(41, { destination: host, text: 'Winter timetable update' })])[0]
    const text = template(file)
    expect(checkWording(file, text)).toBeUndefined()
    expect(checkWording(file, text + ' See R-312.')).toContain('R-312 is outside this file')
    expect(checkWording(file, text + ' See R-041.')).toBeUndefined()
    const approved = act(start(file.reports), { kind: 'approve' })
    expect(approved.files[0].approved).toBeTruthy()
  }
})
