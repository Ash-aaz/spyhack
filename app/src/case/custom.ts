import { isFirstHand } from '../engine/assess'
import { tokens } from '../engine/similarity'
import type { CaseFile, ClaimDef, Item, ItemType, Reliability } from '../engine/types'
import { evidenceId } from '../engine/ids'

export type CustomInput = {
  question?: string
  claims?: { name: string; terms: string[] }[]
  records: {
    source?: string
    text: string
    type?: ItemType
    reliability?: Reliability
    url?: string
    handle?: string
    time?: string
  }[]
}

export const MAX_CASE_BYTES = 64 * 1024
const DEFAULT_QUESTION = 'What do these records establish?'
// No literal phrase from the editor can compile to this pattern.
const ALL_RECORDS = '[\\s\\S]+'

export const exampleCase = JSON.stringify({
  question: 'Will Hallowmere Library open on Sundays, and will readers need to book a seat?',
  claims: [
    { name: 'Sunday opening', terms: ['Sunday', 'weekend opening'] },
    { name: 'Advance booking required', terms: ['advance booking', 'reserve a seat'] },
  ],
  records: [
    {
      source: 'Hallowmere Gazette', type: 'article', time: '2026-05-25T08:00:00Z',
      url: 'https://gazette.example/reading-room',
      text: 'The library may open on Sundays from June. Readers might need to reserve a seat.',
    },
    {
      source: 'Town noticeboard', type: 'social', handle: '@townboard', time: '2026-05-25T08:15:00Z',
      text: 'Sunday opening at the library? Read the report at https://gazette.example/reading-room',
    },
    {
      source: 'Library duty rota', type: 'internal', time: '2026-05-26T09:30:00Z',
      text: 'The approved June rota lists public opening hours every Sunday from 10 am to 2 pm.',
    },
    {
      source: 'Library visitor services', type: 'statement', time: '2026-05-26T12:00:00Z',
      text: 'Readers can walk in. No advance booking is required.',
    },
  ],
} satisfies CustomInput, null, 2)

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(field + ' must be a JSON object.')
  return value as Record<string, unknown>
}

function list(value: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(value) || !value.length || value.length > max) {
    throw new Error(field + ' must be a list with 1 to ' + max + ' entries.')
  }
  return value
}

function fieldText(value: unknown, field: string, max: number, verbatim = false): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(field + ' must contain text.')
  if (value.length > max) throw new Error(field + ' must be at most ' + max + ' characters.')
  return verbatim ? value : value.trim()
}

function missing(value: unknown) {
  return value === undefined || (typeof value === 'string' && !value.trim())
}

function choice<T extends string>(value: unknown, field: string, options: T[], fallback: T): T {
  if (missing(value)) return fallback
  const match = options.find(option => option === (typeof value === 'string' ? value.trim() : value))
  if (!match) throw new Error(field + ' must be one of ' + options.join(', ') + '.')
  return match
}

function claimDefinition(value: unknown, index: number): ClaimDef {
  const label = 'Claim ' + (index + 1)
  const row = object(value, label)
  const name = fieldText(row.name, label + ' name', 72)
  const terms = list(row.terms, label + ' terms', 8).map((term, i) =>
    fieldText(term, label + ' term ' + (i + 1), 80))
  return {
    id: 'C' + (index + 1), short: name, claim: name,
    // The matching engine compiles patterns. A pasted term must only match its literal characters.
    supportPatterns: terms.map(term => term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')),
    againstPatterns: [],
    judgementSupported: 'The analyst identified first-hand support for “' + name + '”.',
    judgementUnverified: '“' + name + '” remains unverified.',
    gaps: [{ text: '[no reviewed first-hand support]', closedWhenFirstHand: true }],
  }
}

function timestamp(value: unknown, field: string): string {
  if (missing(value)) return ''
  const time = fieldText(value, field, 40)
  const iso = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/
  const date = time.slice(0, 10)
  if (!iso.test(time) || !Number.isFinite(Date.parse(time)) || !new Date(date).toISOString().startsWith(date)) {
    throw new Error(field + ' needs a valid ISO date and time with a zone, such as 2026-05-25T08:00:00Z.')
  }
  return new Date(time).toISOString()
}

function webAddress(value: string) {
  return /^https?:\/\/\S+$/i.test(value) && URL.canParse(value)
}

/** Only read authorship from the record header. A link or @mention in the body may cite somebody else. */
function readHeader(item: Item) {
  for (const line of item.text.split(/\r\n?|\n/)) {
    const link = /^(?:URL|Record URL|Permalink):\s*(\S+)$/i.exec(line.trim())
    const author = /^(?:Handle|From):\s*(@\w{1,63})$/i.exec(line.trim())
    if (link && webAddress(link[1])) item.url ??= link[1]
    else if (author) item.handle ??= author[1]
    else {
      const byline = /^(@\w{1,63}):(?:\s|$)/.exec(line.trim())
      if (byline) item.handle ??= byline[1]
      break
    }
  }
}

function record(value: unknown, index: number): Item {
  const label = 'Record ' + (index + 1)
  const row = object(typeof value === 'string' ? { text: value } : value, label)
  // Build a fresh item so pasted IDs, review decisions and other internal state cannot carry over.
  const item: Item = {
    id: evidenceId(index + 1),
    source: {
      name: missing(row.source) ? '[unknown]' : fieldText(row.source, label + ' source', 100),
      reliability: choice<Reliability>(row.reliability, label + ' reliability', ['A', 'B', 'C', 'D', 'E', 'F', 'unknown'], 'unknown'),
    },
    type: choice<ItemType>(row.type, label + ' type', ['article', 'social', 'email', 'internal', 'statement', 'unknown'], 'unknown'),
    text: fieldText(row.text, label + ' text', 2000, true),
    time: timestamp(row.time, label + ' time'),
  }
  if (!missing(row.url)) {
    const url = fieldText(row.url, label + ' URL', 2048)
    if (!webAddress(url)) {
      throw new Error(label + ' URL needs a complete http or https address.')
    }
    item.url = url
  }
  if (!missing(row.handle)) item.handle = fieldText(row.handle, label + ' handle', 64)
  readHeader(item)
  if (isFirstHand(item)) item.review = {}
  return item
}

function checkSize(text: string) {
  if (typeof text !== 'string') throw new Error('Paste some text or choose a file.')
  if (text.length > MAX_CASE_BYTES || new TextEncoder().encode(text).length > MAX_CASE_BYTES) {
    throw new Error('The case must be at most ' + MAX_CASE_BYTES / 1024 + ' KiB.')
  }
}

function validatedItems(records: unknown): Item[] {
  let words = 0
  return list(records, 'Records', 60).map((value, index) => {
    try {
      const item = record(value, index)
      // Similarity compares pairs of word sequences, so bound work across the whole file.
      words += tokens(item.text).length
      if (words > 4000) throw new Error('Shorten the records to at most 4,000 indexed words in total.')
      return item
    } catch (error) {
      if (error instanceof Error) throw Object.assign(error, { recordIndex: index })
      throw error
    }
  })
}

function assessmentFields(rawQuestion: unknown, rawClaims: unknown): Pick<CaseFile, 'question' | 'subject' | 'claims' | 'decision'> {
  const question = missing(rawQuestion) ? DEFAULT_QUESTION : fieldText(rawQuestion, 'Question', 200)
  const judgement = 'The question under review is “' + question + '”.'
  if (rawClaims === undefined || (Array.isArray(rawClaims) && !rawClaims.length)) {
    return {
      question, subject: question,
      claims: [{
        id: 'C1', short: 'All records', claim: 'All records', supportPatterns: [ALL_RECORDS], againstPatterns: [],
        judgementUnverified: 'No specific claim has been assessed.',
        judgementSupported: 'The analyst identified first-hand material. No specific claim has been assessed.',
        gaps: [{ text: '[no specific claim defined]' }],
      }],
      decision: [{ judgement, nextAction: 'Trace the sources, then define a claim to assess the evidence for it.' }],
    }
  }
  const claims = list(rawClaims, 'Claims', 3).map(claimDefinition)
  const names = claims.map(c => c.short.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '))
  if (new Set(names).size !== names.length) throw new Error('Give each claim a unique name.')
  return {
    question, subject: question, claims,
    decision: [
      ...claims.map(c => ({
        claim: c.id, requires: 'first-hand' as const, judgement,
        nextAction: 'Compare the reviewed evidence for “' + c.short + '” with independent sources. Resolve any conflicting accounts before drawing a conclusion.',
      })),
      {
        judgement,
        nextAction: 'Seek first-hand evidence for ' + claims.map(c => '“' + c.short + '”').join(', ') + '. Review each record against the relevant claim.',
      },
    ],
  }
}

/** Rebuild the questions and rules without replacing evidence, identifiers or analyst overrides. */
export function rebuildClaims(file: CaseFile, claims: CustomInput['claims'] = [], question = file.question): CaseFile {
  return { ...file, ...assessmentFields(question, claims) }
}

export function parseCase(text: string): CaseFile {
  checkSize(text)
  if (!text.trim()) throw new Error('Paste a case in JSON format.')
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Invalid JSON. Check the quotes, commas and brackets in your case.')
  }
  const input = object(data, 'The case')
  return {
    title: 'Custom case', organisation: 'Registry', urgency: 'ROUTINE', from: 'Registry', to: 'Case lead',
    ...assessmentFields(input.question, input.claims),
    items: validatedItems(input.records), presets: [],
  }
}

function asRecord(item: Item): CustomInput['records'][number] {
  return {
    text: item.text,
    ...(item.source.name !== '[unknown]' && { source: item.source.name }),
    ...(item.source.reliability !== 'unknown' && { reliability: item.source.reliability }),
    ...(item.type !== 'unknown' && { type: item.type }),
    ...(item.url && { url: item.url }),
    ...(item.handle && { handle: item.handle }),
    ...(item.time && { time: item.time }),
  }
}

/** Export only editable input. Review decisions and approval belong to the local log. */
export function serializeCase(file: CaseFile): CustomInput {
  const input: CustomInput = {
    question: file.question,
    claims: file.claims.filter(c => c.supportPatterns[0] !== ALL_RECORDS).map(c => ({
      name: c.short,
      terms: c.supportPatterns.map(pattern => pattern.replace(/\\(.)/gs, '$1')),
    })),
    records: file.items.map(asRecord),
  }
  parseCase(JSON.stringify(input))
  return input
}

/** One paragraph per record. Blank lines and lines of three or more dashes separate records. */
export function parseRecords(text: string): CustomInput['records'] {
  checkSize(text)
  const paragraphs: string[] = []
  let current = ''
  for (const line of text.match(/[^\r\n]*(?:\r\n?|\n|$)/g) ?? []) {
    if (!line) continue
    if (!line.trim() || /^-{3,}$/.test(line.trim())) {
      if (current) paragraphs.push(current.replace(/(?:\r\n?|\n)$/, ''))
      current = ''
    } else current += line
  }
  if (current) paragraphs.push(current)
  return validatedItems(paragraphs).map(asRecord)
}

/** CSV requires a text header. Optional headers are source,type,reliability,url,handle,time, in any order. */
export function parseCSV(text: string): CustomInput['records'] {
  checkSize(text)
  const csv = text.replace(/^\uFEFF/, '')
  const columns = ['text', 'source', 'type', 'reliability', 'url', 'handle', 'time']
  const records: Record<string, string>[] = []
  let headers: string[] = []
  let cells: string[] = []
  let field = ''
  let quoted = false
  let closed = false
  const invalid = (reason: string) => {
    if (!headers.length) throw new Error('CSV header ' + reason)
    throw Object.assign(new Error('CSV row ' + (records.length + 2) + ' ' + reason), { recordIndex: records.length })
  }
  // A newline inside a quoted field belongs to the evidence. A doubled quote is a single literal quote.
  for (let i = 0; i <= csv.length; i++) {
    const char = csv[i] ?? '\n'
    if (quoted) {
      if (char !== '"') field += char
      else if (csv[i + 1] === '"') { field += '"'; i++ }
      else { quoted = false; closed = true }
      continue
    }
    if (char === ',' || char === '\n' || char === '\r') {
      if (char === '\r' && csv[i + 1] === '\n') i++
      if (char !== ',' && !cells.length && !field && !closed) continue
      cells.push(field)
      field = ''
      closed = false
      if (char === ',') continue
      if (!headers.length) {
        headers = cells.map(cell => cell.trim().toLowerCase())
        if (!headers.includes('text') || headers.some(name => !columns.includes(name))) {
          throw new Error('CSV needs a text column. Supported headers are ' + columns.join(', ') + '.')
        }
        if (new Set(headers).size !== headers.length) throw new Error('CSV headers must be unique.')
      } else {
        if (cells.length !== headers.length) invalid('must contain ' + headers.length + ' fields.')
        records.push(Object.fromEntries(headers.map((name, index) => [name, cells[index]])))
      }
      cells = []
    } else if (closed) invalid('has characters after a quoted field.')
    else if (char === '"') {
      if (field) invalid('contains an unexpected quote.')
      quoted = true
    } else field += char
  }
  if (quoted) invalid('has an unclosed quote.')
  return validatedItems(records).map(asRecord)
}
