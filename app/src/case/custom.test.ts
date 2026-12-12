import { describe, expect, it } from 'vitest'
import { matchClaims } from '../engine/assess'
import { view, type Entry } from '../state/log'
import { exampleCase, MAX_CASE_BYTES, parseCase, parseCSV, parseRecords, rebuildClaims, serializeCase, type CustomInput } from './custom'

const claim = { name: 'Studio relocation', terms: ['new studio'] }
const record = { source: 'Arts bulletin', text: 'The gallery is repainting its lobby.' }
const art: CustomInput = { question: 'Is the studio moving?', claims: [claim], records: [record] }
const parse = (input: unknown) => parseCase(JSON.stringify(input))

describe('custom Registry cases', () => {
  it('traces an explicit link and holds both first-hand records for independent review', () => {
    const file = parseCase(exampleCase)
    expect(file.presets).toEqual([])
    expect(file.claims.map(c => c.id)).toEqual(['C1', 'C2'])
    const opening = view(file, [])
    expect(opening.derived.unverified).toEqual(new Set(['E-003', 'E-004']))
    expect(opening.assessment.findings[0].origins).toMatchObject([{ id: 'E-001', copies: ['E-002'] }])
    expect(opening.assessment.findings.every(f => !f.firstHand.length && !f.against.length)).toBe(true)
    const reviews: Entry[] = [
      { id: 1, initials: 'AB', at: '2026-05-26T13:00:00Z', act: {
        kind: 'review', itemId: 'E-003', claimId: 'C1', claimShort: file.claims[0].short,
        decision: 'direct', label: 'Direct support',
      } },
      { id: 2, initials: 'AB', at: '2026-05-26T13:01:00Z', act: {
        kind: 'review', itemId: 'E-004', claimId: 'C2', claimShort: file.claims[1].short,
        decision: 'against', label: 'Counterevidence',
      } },
    ]
    const reviewed = view(file, reviews)
    expect(reviewed.assessment.findings[0].firstHand).toEqual(['E-003'])
    expect(reviewed.assessment.findings[1]).toMatchObject({ firstHand: [], against: ['E-004'] })
    expect(reviewed.assessment.nextAction).toContain(file.claims[0].short)
    expect(reviewed.assessment.nextAction).not.toBe(opening.assessment.nextAction)
    expect(reviewed.brief[0].text).toContain('E-003')
    expect(reviewed.brief[0].text).toContain('E-004')
    expect(view(file, []).signature).toEqual(opening.signature)
  })

  it('drafts a neutral brief for an unrelated case with no matches and leaves unknown facts unset', () => {
    const file = parse(art)
    expect(file.items[0]).toMatchObject({ id: 'E-001', type: 'unknown', time: '', source: { reliability: 'unknown' } })
    const { brief, assessment } = view(file, [])
    expect(assessment.findings[0].mentions).toEqual([])
    const content = brief.map(p => p.text).join(' ')
    expect(content).toContain(art.question)
    expect(content).toContain('“Studio relocation” remains unverified')
    expect(assessment.nextAction).toContain(claim.name)
    expect(content).not.toMatch(/Northbridge|portal|warning|library|Sunday|E-\d+/i)
  })

  it('preserves verbatim evidence and ignores imported decisions and identifiers', () => {
    const text = '  We are not renting a new studio.\n'
    const item = { ...record, text, type: 'statement', id: 'E-999', review: { C1: 'direct' }, time: '2026-05-25T09:30:00+01:00' }
    const file = parse({ ...art, records: [item] })
    expect(file.items[0]).toMatchObject({ text, id: 'E-001', review: {}, time: '2026-05-25T08:30:00.000Z' })
    expect(view(file, []).assessment.findings[0].firstHand).toEqual([])
  })

  it('treats punctuation and regular expression syntax as literal words', () => {
    const term = 'C++ [A-Z].*? (a+)+$ | {4} \\d ^'
    const file = parse({ ...art, claims: [{ ...claim, terms: [term] }] })
    expect(matchClaims({ text: 'Any words or a digit 4' }, file.claims)).toEqual([])
    expect(matchClaims({ text: 'Poster for ' + term.toLowerCase() }, file.claims)[0].matched).toBe(term.toLowerCase())
  })

  it('allocates all 60 record IDs and up to three claim IDs in input order', () => {
    const claims = ['A', 'B', 'C'].map(name => ({ name, terms: [name] }))
    const file = parse({ ...art, claims, records: Array(60).fill(record) })
    expect(file.claims[2].id).toBe('C3')
    expect(file.items[59].id).toBe('E-060')
  })

  it('reports malformed JSON, duplicate claims and byte or word limits', () => {
    expect(() => parseCase(' ')).toThrow(/paste/i)
    expect(() => parseCase('{')).toThrow(/invalid JSON/i)
    expect(parseCase(JSON.stringify(art).padEnd(MAX_CASE_BYTES)).question).toBe(art.question)
    expect(() => parseCase(' '.repeat(MAX_CASE_BYTES + 1))).toThrow(/64 KiB/)
    expect(() => parseCase('é'.repeat(MAX_CASE_BYTES / 2 + 1))).toThrow(/64 KiB/)
    expect(() => parse({ ...art, claims: [claim, { ...claim, name: ' STUDIO  relocation ' }] })).toThrow(/unique/i)
    expect(() => parse({ ...art, records: Array(5).fill({ ...record, text: 'a '.repeat(900) }) })).toThrow(/4,000/)
  })

  it.each([
    [null, /case/i],
    [{ ...art, question: false }, /question/i],
    [{ ...art, question: 'a'.repeat(201) }, /question/i],
    [{ ...art, claims: null }, /claims/i],
    [{ ...art, claims: Array(4).fill(claim) }, /claims/i],
    [{ ...art, claims: [{ name: ' ', terms: ['x'] }] }, /claim 1 name/i],
    [{ ...art, claims: [{ ...claim, terms: [] }] }, /claim 1 terms/i],
    [{ ...art, claims: [{ ...claim, terms: [null] }] }, /claim 1 term 1/i],
    [{ ...art, records: [] }, /records/i],
    [{ ...art, records: Array(61).fill(record) }, /records/i],
  ] as const)('rejects malformed case %# with a field-specific error', (input, error) => {
    expect(() => parse(input)).toThrow(error)
  })

  it.each([
    ['source', 23], ['text', 33], ['text', 'a'.repeat(2001)], ['type', 'memo'], ['reliability', 'G'],
    ['url', 'javascript:void(0)'], ['url', 'https://'], ['handle', {}], ['time', 'later'], ['time', '2026-02-30T09:00:00Z'],
  ] as const)('rejects invalid record field %s', (key, value) => {
    const invalid = () => parse({ ...art, records: [record, { ...record, [key]: value }] })
    expect(invalid).toThrow(new RegExp('Record 2 ' + key, 'i'))
    expect(invalid).toThrow(expect.objectContaining({ recordIndex: 1 }))
  })
})

describe('text-only records and editable claims', () => {
  it('shows all records by default, without attributing a source, timestamp or assessment', () => {
    const records = [{ text: '  Original text.  ' }, 'A second report.', { source: ' ', type: '', text: 'Three.\nMore.' }]
    const file = parse({ records })
    expect(parse({ records, claims: [], question: ' ' })).toEqual(file)
    expect(file.claims.map(c => c.short)).toEqual(['All records'])
    expect(file.items[0]).toEqual({
      id: 'E-001', time: '', type: 'unknown', text: '  Original text.  ',
      source: { name: '[unknown]', reliability: 'unknown' },
    })
    const { assessment } = view(file, [])
    expect(assessment.findings[0]).toMatchObject({ mentions: ['E-001', 'E-002', 'E-003'], firstHand: [] })
    expect(assessment.nextAction).toMatch(/define a claim/i)
    expect(parse(serializeCase(file))).toEqual(file)
  })

  it('preserves internal whitespace and line endings between blank or dashed separators', () => {
    const first = '  Artist statement\r\nFirst line of the report.  '
    const pasted = '\r\n' + first + '\r\n \r\nSecond -- text\n---\nThird\n  ----- \n\nFourth'
    expect(parseRecords(pasted)).toEqual([{ text: first }, { text: 'Second -- text' }, { text: 'Third' }, { text: 'Fourth' }])
    expect(() => parseRecords(' \n---\n\n')).toThrow(/records/i)
    expect(() => parseRecords(Array(61).fill('A').join('\n\n'))).toThrow(/60/)
    expect(() => parseRecords('A\n\n' + 'x'.repeat(2001))).toThrow(expect.objectContaining({ recordIndex: 1 }))
  })

  it('infers an owner only from a header and traces citations to the right record', () => {
    const url = 'https://gallery.example/post'
    const first = 'Permalink: ' + url + '\nHandle: @gallery\nA new exhibition opens.'
    const second = 'RT @gallery: More here ' + url
    const records = parseRecords(first + '\n\n' + second + '\n\n@critic: I visited today.')
    expect(records).toEqual([{ text: first, url, handle: '@gallery' }, { text: second }, { text: '@critic: I visited today.', handle: '@critic' }])
    const file = parse({ records })
    expect(view(file, []).assessment.findings[0].links).toMatchObject([{ from: 'E-002', to: 'E-001' }])
    const external = { text: first, url: 'https://post.example/blog', handle: '@publisher' }
    expect(parse({ records: [external] }).items[0]).toMatchObject(external)
  })

  it('rebuilds only the questions and advice and leaves evidence and existing reviews intact', () => {
    const file = parse({ records: [{ type: 'internal', text: 'We moved to a new studio.' }] })
    file.items[0].review = { C1: 'direct' }
    const before = structuredClone(file)
    const edited = rebuildClaims(file, [claim], art.question)
    expect(file).toEqual(before)
    expect(edited.items).toEqual(file.items)
    expect(edited.claims[0].short).toBe(claim.name)
    expect(edited.subject).toBe(art.question)
    expect(edited.decision[0].nextAction).toContain(claim.name)
    expect(rebuildClaims(edited, []).claims[0].short).toBe('All records')
    expect(() => rebuildClaims(file, [claim, claim])).toThrow(/unique/)
    const exported = serializeCase(edited)
    expect(exported.records[0]).not.toHaveProperty('review')
    expect(parse(exported).items[0].review).toEqual({})
  })

  it('round-trips literal punctuation, metadata and text through JSON with fresh inputs', () => {
    const file = rebuildClaims(parseCase(exampleCase), [{ name: 'Book club', terms: ['(2+2)?', '\\d+|[a-z]', 'a.b\\c', '[\\s\\S]+'] }])
    const exported = serializeCase(file)
    expect(parse(exported)).toEqual(file)
    exported.records[0].text = 'Changed in editor'
    expect(file.items[0].text).not.toBe(exported.records[0].text)
    expect(() => serializeCase({ ...file, items: [] })).toThrow(/records/i)
  })
})

describe('CSV import', () => {
  it('reads quoted commas, newlines and escaped quotes in any column order', () => {
    const csv = '\uFEFFSource,Text,Type,Reliability\r\n"Desk, A","  Row one\r\nHe said ""yes"".  ",internal,B\r\n,Another line,,\r\n'
    const records = parseCSV(csv)
    expect(records).toEqual([
      { source: 'Desk, A', text: '  Row one\r\nHe said "yes".  ', type: 'internal', reliability: 'B' },
      { text: 'Another line' },
    ])
    expect(parse({ records }).items[0].review).toEqual({})
    expect(parseCSV('text\nOne\nTwo')).toEqual([{ text: 'One' }, { text: 'Two' }])
  })

  it.each([
    ['source\nDesk', /text column/i], ['text,bad\nx,y', /supported headers/i], ['text,TEXT\nx,y', /unique/],
    ['text\n', /records/i], ['text\n""', /record 1 text/i],
  ] as const)('reports invalid CSV header or missing evidence %#', (csv, issue) => {
    expect(() => parseCSV(csv)).toThrow(issue)
  })

  it.each(['"unclosed', '"closed"trailing', 'stray"', 'too,many'])('reports the affected logical row for %s', bad => {
    const invalid = () => parseCSV('text\n"first\nparagraph"\n' + bad)
    expect(invalid).toThrow(/CSV row 3/)
    expect(invalid).toThrow(expect.objectContaining({ recordIndex: 1 }))
  })
})
