import { describe, expect, it } from 'vitest'
import { possibleLinks } from '../engine/trace.ts'
import { NO_SOURCE } from '../engine/types.ts'
import { addCase, append, exportCase, fileReports, importCase, LEGACY_STORE, loadCases, pasteReports, saveCases, STORE } from './cases.ts'
import { derive, nextReportNumber } from './log.ts'

function storage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
  }
}
const reports = pasteReports('A gallery opens.\n---\nA café opens.', true)
const first = { name: 'Gallery', entries: fileReports([], reports, 'typed by the analyst').entries }

describe('Check case intake', () => {
  it('keeps one article verbatim by default and splits only in multiple mode', () => {
    const text = '  First line.\r\nSecond line.\r\n \r\nThird paragraph.\n  ---- \nA -- B'
    expect(pasteReports(text, false)).toEqual([{ text, source: NO_SOURCE, url: '' }])
    expect(pasteReports(text, true).map(r => r.text)).toEqual(['  First line.\r\nSecond line.', 'Third paragraph.', 'A -- B'])
    expect(() => pasteReports('   ', false)).toThrow(/paste a report/i)
    expect(() => pasteReports(Array(61).fill('A').join('\n\n'), true)).toThrow(/60/)
  })

  it('imports plain text, optional source data and a Registry-compatible records list', () => {
    const result = importCase(JSON.stringify({ records: [{ text: 'One.' }, { text: 'Two.', source: 'Gazette', url: 'https://gazette.example' }] }))
    expect(result.name).toBe('Untitled case')
    expect(derive(result.entries).reports).toEqual([
      { id: 'R-001', text: 'One.', source: NO_SOURCE, url: '' },
      { id: 'R-002', text: 'Two.', source: 'Gazette', url: 'https://gazette.example' },
    ])
  })

  it('round-trips reports, analyst choices and undo history while checking consistency', () => {
    const confidence = append(first.entries, { kind: 'confidence', reportId: 'R-001', level: 'moderate' })
    const excluded = append(confidence, { kind: 'exclude', reportId: 'R-002' })
    const reviewed = { ...first, entries: append(excluded, { kind: 'undo', target: 3 }) }
    const text = exportCase(reviewed)
    expect(importCase(text)).toEqual(reviewed)
    expect(() => importCase(text.replace('gallery', 'shop'))).toThrow(/history/)
    expect(() => importCase(JSON.stringify({ records: [], history: [{ ...first.entries[0], act: { kind: 'undo', target: 1 } }] }))).toThrow(/history/)
  })

  it('preserves optional media and verification marks without requesting a network service', () => {
    const backup = JSON.parse(exportCase(first))
    const extract = { description: 'Gallery window', notes: ['Fictional exhibit'], thumb: 'data:image/jpeg;base64,AA==' }
    backup.history[0].act.reports[0].extracted = extract
    const evidence = { evidence: 'Fictional opening notice', status: 'supported', links: [] }
    backup.history.push({ ...backup.history[0], id: 2, act: {
      kind: 'verify', model: 'test', reportId: 'R-001', claim: 'The gallery opened.', result: { claim: evidence, sources: [] },
    } })
    const saved = importCase(JSON.stringify(backup))
    expect(importCase(exportCase(saved))).toEqual(saved)
    extract.thumb = 'https://gallery.example/preview.jpg'
    expect(() => importCase(JSON.stringify(backup))).toThrow(/history/)
  })

  it.each(['{}', '{', '{"records":[{}]}', '{"records":[{"text":"A","url":1}]}'])('rejects malformed JSON input without opening a case', input => {
    expect(() => importCase(input)).toThrow()
  })
})

describe('local case isolation', () => {
  it('reads the legacy log without changing it or resurrecting it after all cases close', () => {
    const store = storage()
    const legacy = JSON.stringify(first.entries)
    store.setItem(LEGACY_STORE, legacy)
    const loaded = loadCases(store)
    expect(loaded.cases[0].entries).toEqual(first.entries)
    expect(store.getItem(STORE)).toBeNull()
    const saved = saveCases(loaded, addCase(loaded.cases, { name: 'Next', entries: [] }), store)
    expect(loadCases(store)).toEqual(saved)
    saveCases(saved, [], store)
    expect(loadCases(store).cases).toEqual([])
    expect(store.getItem(LEGACY_STORE)).toBe(legacy)
  })

  it('duplicates a case without sharing later changes or report numbering', () => {
    const [copy, original] = addCase(addCase([], first), { ...first, name: 'Gallery (copy)' })
    expect(copy.id).not.toEqual(original.id)
    const next = fileReports(copy.entries, [reports[0]], 'typed')
    expect(next.ids).toEqual(['R-003'])
    expect(nextReportNumber(original.entries)).toBe(3)
    expect(nextReportNumber(next.entries)).toBe(4)
    expect(derive(original.entries).reports).toHaveLength(2)
  })

  it('does not overwrite unreadable data, a newer tab or unavailable browser storage', () => {
    const store = storage()
    const empty = loadCases(store)
    const data = addCase([], first)
    const newer = saveCases(empty, data, store)
    expect(saveCases(empty, [], store).warning).toMatch(/another tab/)
    expect(loadCases(store)).toEqual(newer)
    store.setItem(STORE, '{')
    expect(saveCases(loadCases(store), data, store).warning).toBeTruthy()
    expect(store.getItem(STORE)).toBe('{')
    const failed = saveCases(empty, data, { ...storage(), setItem: () => { throw new Error('Storage full') } })
    expect(failed.warning).toBeTruthy()
    expect(failed.cases).toEqual(data)
  })

  it('does not reuse a wording match from a different case with the same IDs and text lengths', () => {
    const template = { source: NO_SOURCE, url: '' }
    const a = { ...template, id: 'R-001', text: 'one two six one two six' }
    const b = { ...a, id: 'R-002' }
    expect(possibleLinks([a, b], [])).toHaveLength(1)
    expect(possibleLinks([{ ...a }, { ...b, text: 'red fox sat red fox sat' }], [])).toHaveLength(0)
  })
})
