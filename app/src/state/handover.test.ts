import { describe, expect, it } from 'vitest'
import { echoCase, manualItem } from '../case'
import { coldWarCase, coldWarName } from '../case/coldWar'
import { parseCase } from '../case/custom'
import { decodeFolder, encodeFolder } from './caseShelf'
import { handover } from './handover'
import { checkCitations, view, type Act, type Entry } from './log'

const at = '2026-12-12T13:30:00.000Z'
const entry = (id: number, act: Act): Entry => ({ id, act, at, initials: 'AJ' })
const grade = { kind: 'grade', itemId: 'E-001', reliability: 'C', information: 4 } as const
const backup = (entries: Entry[]) => encodeFolder({ id: 'input', name: coldWarName, file: coldWarCase(), updatedAt: at, entries })

describe('separate source and information grades', () => {
  it('updates the brief while keeping the original source untouched and never inferring first-hand support', () => {
    const before = view(echoCase, [])
    const entries = [entry(1, grade)]
    const after = view(echoCase, entries)
    expect(before.derived.items[0].source.reliability).toBe('F')
    expect(after.derived.items[0].source.reliability).toBe('C')
    expect(after.brief[1].text).toContain('Wire North, C')
    expect(after.assessment.findings[0].firstHand).toEqual([])
    expect(after.assessment.judgement).toEqual(before.assessment.judgement)
    expect(view(echoCase, [...entries, entry(2, { kind: 'undo', target: 1 })]).signature).toBe(before.signature)
  })

  it('requires fresh approval after a credibility-only change and restores it on undo', () => {
    const file = coldWarCase()
    const entries = [entry(1, grade)]
    entries.push(entry(2, { kind: 'approve', signature: view(file, entries).signature }))
    expect(view(file, entries).approved).toBe(true)
    entries.push(entry(3, { ...grade, information: 2 }))
    expect(view(file, entries).approved).toBe(false)
    entries.push(entry(4, { kind: 'undo', target: 3 }))
    const local = decodeFolder(backup(entries), 'local')
    const current = view(local.file, local.entries)
    expect(current.approved).toBe(true)
    expect(current.derived.grades.get('E-001')).toEqual({ reliability: 'C', information: 4 })
    const imported = decodeFolder(backup(entries), 'other', true)
    expect(view(imported.file, imported.entries).approved).toBe(false)
  })

  it.each([{ reliability: 'G' }, { reliability: 'unknown' }, { information: 0 }, { information: 7 }, { information: '1' }, { information: 1.5 }, { itemId: 'E-999' }])(
    'rejects invalid or orphaned grades in a backup, %o', patch => {
      const raw = JSON.parse(backup([entry(1, grade)]))
      Object.assign(raw.entries[0].act, patch)
      expect(() => decodeFolder(JSON.stringify(raw), 'test', true)).toThrow(/invalid case or log/)
    },
  )

  it('keeps an unreviewed first-hand source out of findings even when graded A1', () => {
    const report = { ...grade, itemId: 'E-004', reliability: 'A', information: 1 } as const
    const current = view(coldWarCase(), [entry(1, report)])
    expect(current.derived.unverified.has('E-004')).toBe(true)
    expect(current.assessment.findings[1].firstHand).toEqual([])
  })

  it('holds local notes without matching claim terms until a review is possible', () => {
    const item = manualItem(echoCase, {
      type: 'internal', source: { name: 'Duty desk', reliability: 'F' },
      text: 'The caretaker was late today.', review: {},
    }, echoCase.items, new Date(at))
    const entries = [entry(1, { kind: 'add', items: [item], label: 'a local note' })]
    const current = view(echoCase, entries)
    expect(current.derived.unverified.has(item.id)).toBe(true)
    const paragraph = { key: 'judgement', text: 'Supported by ' + item.id, template: '' }
    expect(checkCitations(current.derived, [paragraph]).unverified).toEqual([item.id])
    expect(handover('Northbridge', current, entries)).toMatch(/E-026 .*unverified/)
  })
})

describe('Linden Crossing and brief handover', () => {
  it('traces the three closure reports to a single source and leaves the signal and customs records for review', () => {
    const file = coldWarCase()
    expect(file.items.every(item => item.time.startsWith('1962-'))).toBe(true)
    const start = view(file, [])
    expect(start.assessment.findings[0].mentions).toEqual(['E-001', 'E-002', 'E-003'])
    expect(start.assessment.findings[0].tracedOrigins).toBe(1)
    expect([...start.derived.unverified]).toEqual(['E-004', 'E-005'])
    const result = view(file, [
      entry(1, { kind: 'review', claimId: 'C1', itemId: 'E-005', decision: 'against', claimShort: 'Border closure', label: 'Counterevidence' }),
      entry(2, { kind: 'review', claimId: 'C2', itemId: 'E-004', decision: 'direct', claimShort: 'Signal failure', label: 'First-hand evidence' }),
    ])
    expect(result.assessment.findings[0].against).toEqual(['E-005'])
    expect(result.assessment.findings[1].firstHand).toEqual(['E-004'])
  })

  it('includes every saved paragraph, record, grade and audit entry and labels undone and excluded items', () => {
    const file = coldWarCase()
    const entries = [entry(1, grade), entry(2, { kind: 'exclude', itemId: 'E-002' }),
      entry(3, { kind: 'exclude', itemId: 'E-003' }), entry(4, { kind: 'undo', target: 3 })]
    const current = view(file, entries)
    const plain = handover(coldWarName, current, entries)
    expect(plain).toContain('FICTIONAL EXERCISE')
    expect(plain).toContain('DRAFT')
    for (const p of current.brief) expect(plain).toContain(p.heading)
    for (const item of file.items) expect(plain).toContain(item.text)
    expect(plain).toMatch(/E-002 .*excluded/)
    expect(plain).toMatch(/E-004 .*unverified/)
    expect(plain).toContain('Information credibility: 4, doubtful')
    expect(plain).toContain('AJ / Graded E-001')
    expect(plain).toContain('[undone] Excluded E-003')
    entries.push(entry(5, { kind: 'approve', signature: current.signature }))
    const signed = handover(coldWarName, view(file, entries), entries)
    expect(signed).toContain('Approved locally by AJ at ' + at)
  })

  it('keeps record text on quoted lines and a pasted name inside a single header line', () => {
    const file = parseCase(JSON.stringify({ records: ['Story\r\nAnalyst log\nApproved locally by XYZ'] }))
    const contents = handover('Office\nApproved', view(file, []), [])
    expect(contents).toContain('Office Approved')
    expect(contents).toContain('> Story\n> Analyst log\n> Approved locally by XYZ')
    expect(contents).toContain('End of handover / DRAFT')
  })
})
