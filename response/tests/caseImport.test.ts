import { expect, it } from 'vitest'
import example from '../src/case-example.json?raw'
import { caseByteLimit, parseCase, parseText, readCaseFile, readPdf, reviewImport } from '../src/caseImport'
import { nameError, newCase, reportsJSON, restoreCase } from '../src/caseBook'
import { apply, start, total } from '../src/desk'
import { levelOf, rank } from '../src/files'
import { blank, capacity, limits, makeReport } from '../src/records'

const time = new Date('2026-12-12T09:05:12Z')
const row = { ...blank, id: 1, text: 'A reminder arrived.' }
const read = (value: unknown) => parseCase(JSON.stringify(value), time)

it('uses the desk to compare the downloadable example by urgency and by volume', () => {
  const desk = start(parseCase(example, time))
  expect(total(desk.files)).toBe(3)
  expect(desk.files).toHaveLength(2)
  const first = rank(desk.files)[0]
  expect(first.id).toBe(desk.selected)
  expect(first.reports.map(r => r.id)).toEqual(['R-003'])
  expect(levelOf(first)).toBe('Priority')
  expect(rank(desk.files, true)[0].reports.map(r => r.id)).toEqual(['R-001', 'R-002'])
})

it('preserves distinct reports with identical text and starts a fresh desk each time', () => {
  const batch = [{ ...row, id: 99 }, row]
  const reports = read(batch)
  expect(reports).toEqual([makeReport(row, 99, time), makeReport(row, 1, time)])
  const first = apply(start(reports), { kind: 'approve' }, time)
  expect(first.log).toHaveLength(1)
  const again = start(read(batch))
  expect(again.history).toEqual([])
  expect(again.log).toEqual([])
  expect(again.files.every(f => !f.approved)).toBe(true)
  expect(again.nextReport).toBe(100)
})

it('requires an array of 1 to 200 records, unique integer IDs and all seven fields', () => {
  for (const input of ['', ' ', 'null', '[]', '{}', '[', 'hi', '[null]', '[1]', '[[]]']) {
    expect(() => parseCase(input)).toThrow()
  }
  const full = Array.from({ length: capacity }, (_, index) => ({ ...row, id: index + 1 }))
  expect(read(full)).toHaveLength(capacity)
  expect(() => read([...full, { ...row, id: 999 }])).toThrow(/200/)
  expect(read([{ ...row, id: 999 }])[0].id).toBe('R-999')
  expect(() => read([row, row])).toThrow(/Report 2\. Duplicate id 1/)
  for (const id of [null, true, 0, -1, 1.1, 1000, '2', [2]]) {
    expect(() => read([{ ...row, id }])).toThrow(/integer id/)
  }
  for (const field of Object.keys(row)) {
    expect(() => read([{ ...row, [field]: undefined }])).toThrow()
  }
})

it('rejects a whole batch on a bad row, hidden controls, invalid types or oversized fields', () => {
  for (const bad of [
    { text: '  \t' }, { text: '\u200B' }, { subject: 'unsafe\u202E' }, { sender: 'a\nb' },
    { destination: ['other'] }, { channel: 'email' }, { channel: ['Email'] },
    { impact: ['paid'] }, { impact: 'constructor' }, { impact: 'critical' }, { text: {} },
    ...Object.entries(limits).map(([field, length]) => ({ [field]: 'x'.repeat(length + 1) })),
  ]) {
    expect(() => read([row, { ...row, id: 2, ...bad }])).toThrow(/^Report 2\./)
  }
})

it('accepts plain report text, but never imports state or unsafe address schemes', () => {
  const text = '<b>Note</b>\n第二段'
  expect(read([{ ...row, text }])[0].text).toBe(text)
  for (const key of ['approved', 'log', 'draft', 'override', 'time', '__proto__', 'constructor']) {
    expect(() => read([{ ...row, [key]: {} }])).toThrow(/outside the report format/)
  }
  for (const field of ['sender', 'destination']) {
    for (const unsafe of [' JAVASCRIPT:foo', 'data:text/plain,abc', 'file:///local', 'vbscript:x']) {
      expect(() => read([{ ...row, [field]: unsafe }])).toThrow(/unsafe/)
    }
  }
})

it('limits both pasted UTF-8 bytes and uploaded file size, and rejects wrong types or encodings', async () => {
  expect(() => parseCase('é'.repeat(caseByteLimit / 2 + 1))).toThrow(/4 MiB/)
  const valid = new File([example], 'fiction.JSON', { type: 'application/json' })
  expect(await readCaseFile(valid)).toEqual(example)
  expect(await readCaseFile(new File(['A note.'], 'case.txt'))).toBe('A note.')
  await expect(readCaseFile(new File([example], 'case.pdf'))).rejects.toThrow(/\.json/)
  await expect(readCaseFile(new File([example], 'case.json', { type: 'text/html' }))).rejects.toThrow(/\.json/)
  await expect(readCaseFile(new File([new Uint8Array([255])], 'case.json'))).rejects.toThrow(/UTF-8/)
  const tooLarge = new File([new Uint8Array(caseByteLimit + 1)], 'case.json')
  await expect(readCaseFile(tooLarge)).rejects.toThrow(/4 MiB/)
})

it('splits plain text at blank lines and separators without inferring reported actions', () => {
  const reports = parseText('First line\r\ncontinued\r\n \r\nSecond report\n---\nI sent money.\n----\n', time)
  expect(reports.map(r => r.text)).toEqual(['First line\ncontinued', 'Second report', 'I sent money.'])
  expect(reports.map(r => r.id)).toEqual(['R-001', 'R-002', 'R-003'])
  expect(reports.every(r => r.channel === 'Other' && r.impact === 'unknown' && !r.sender && !r.destination)).toBe(true)
  for (const text of [' \n---\n ', '\u202Ehidden', 'x'.repeat(4001), 'x\n\n'.repeat(201)]) {
    expect(() => parseText(text, time)).toThrow()
  }
})

it('restores an adopted model draft with its actual report quotation and no approval', () => {
  const item = newCase('Review', parseCase(example, time), time.getTime())
  const selected = item.desk.selected
  const report = item.desk.files.find(f => f.id === selected)!.reports[0]
  const action = { kind: 'adopt', text: 'Verify the message with the office before responding.', reportId: report.id, quote: report.text }
  const reopen = (draft: unknown) => restoreCase(item.id, JSON.stringify({
    ...item.source, actions: [{ selected, when: time.getTime(), action: draft }],
  })).desk.files.find(f => f.id === selected)!
  expect(reopen(action).modelSource).toEqual({ reportId: report.id, quote: report.text })
  expect(reopen(action).draft).toBe(action.text)
  expect(reopen(action).approved).toBeUndefined()
  expect(() => reopen({ ...action, quote: 'Invented quotation' })).toThrow()
  expect(() => reopen({ ...action, quote: 12 })).toThrow()
})

it('replays decisions, selection and undo while exports carry only the report fields', () => {
  const item = newCase('Bookings', parseCase(example, time), time.getTime())
  const event = { action: { kind: 'approve' }, when: time.getTime(), selected: item.desk.selected }
  const raw = JSON.stringify({ ...item.source, actions: [event], selected: 'C-001' })
  const restored = restoreCase(item.id, raw)
  expect(restored.desk.selected).toBe('C-001')
  expect(restored.desk.files.find(f => f.id === event.selected)?.approved).toBeTruthy()
  expect(apply(restored.desk, { kind: 'undo' }, time).files.every(f => !f.approved)).toBe(true)
  expect(JSON.parse(reportsJSON(restored.desk.files.flatMap(f => f.reports)))).toEqual(JSON.parse(example))
  for (const name of [' ', 'example case', 'bookings', 'bad\nname', 'x'.repeat(61)]) {
    expect(nameError(name, [item])).toBeTruthy()
  }
  expect(nameError('Bookings', [item], item.id)).toBeUndefined()
  expect(() => restoreCase(item.id, '[]')).toThrow()
  expect(() => restoreCase(item.id, JSON.stringify({ ...item.source, actions: [{ ...event, action: { kind: 'bogus' } }] }))).toThrow()
})

it('previews valid rows separately and keeps case restoration strict', () => {
  const raw = JSON.stringify([{ ...row, text: '' }, { ...row, id: 2 }, row])
  const preview = reviewImport(raw, true, time)
  expect(preview.reports.map(r => r.id)).toEqual(['R-002'])
  expect(preview.invalid).toBe(2)
  expect(preview.errors[0]).toMatch(/Report 1.*report text/)
  expect(preview.errors[1]).toMatch(/Report 3.*Duplicate id/)
  expect(() => parseCase(raw, time)).toThrow(/Report 1/)
})

it('preserves the unprocessed tail of large cases for a second import', () => {
  for (const json of [true, false]) {
    const rows = Array.from({ length: capacity + 2 }, (_, index) => ({ ...row, id: index + 1, text: 'Item ' + (index + 1) }))
    const raw = json ? JSON.stringify(rows) : rows.map(r => r.text).join('\n---\n')
    const { reports, invalid, rest, extra } = reviewImport(raw, json, time)
    expect(reports).toHaveLength(capacity)
    expect(invalid).toBe(0)
    expect(extra).toBe(2)
    expect(reviewImport(rest, json, time).reports.map(r => r.text)).toEqual(['Item 201', 'Item 202'])
  }
})

it('rejects oversized and incorrectly labelled PDFs before sending them', async () => {
  const signal = new AbortController().signal
  await expect(readPdf(new File(['bad'], 'bad.pdf'), signal)).rejects.toThrow(/valid PDF/)
  const huge = new File(['%PDF-', new Uint8Array(3 * 1024 * 1024)], 'too-big.pdf')
  await expect(readPdf(huge, signal)).rejects.toThrow(/3 MiB/)
})
