import { NO_SOURCE, type Report } from '../engine/types.ts'
import { derive, nextReportNumber, reportId, type Act, type Entry } from './log.ts'

export const LEGACY_STORE = 'echo-check-v1'
export const STORE = 'echo-check-cases-v2'
export const ANALYST_INITIALS = 'AJ'
export const FILE_LIMIT = 1024 * 1024
export type NewReport = Omit<Report, 'id'>
export type CaseData = { name: string; entries: Entry[] }
export type CheckCase = CaseData & { id: number }
// The first case is open. One atomic write keeps the index and the individual logs in sync.
export type Shelf = { cases: CheckCase[]; snapshot: string | null; warning?: string }
type Store = Pick<Storage, 'getItem' | 'setItem'>

export const caseName = (name: string) => name.trim() || 'Untitled case'

export function append(entries: Entry[], act: Act): Entry[] {
  return [...entries, { id: (entries.at(-1)?.id ?? 0) + 1, at: new Date().toISOString(), initials: ANALYST_INITIALS, act }]
}

export function fileReports(entries: Entry[], reports: NewReport[], label: string) {
  const start = nextReportNumber(entries)
  const numbered = reports.map((report, i) => ({ ...report, id: reportId(start + i) }))
  return { entries: append(entries, { kind: 'file', reports: numbered, label }), ids: numbered.map(r => r.id) }
}

export function addCase(cases: CheckCase[], data: CaseData): CheckCase[] {
  const id = cases.reduce((next, item) => Math.max(next, item.id + 1), Date.now())
  return [{ id, name: caseName(data.name), entries: data.entries }, ...cases]
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'

// Media controls may be absent in the offline desk. Their saved marks still belong to the case.
function validEvidence(value: unknown) {
  return isObject(value) && isText(value.status) && isText(value.evidence)
    && Array.isArray(value.links) && value.links.every((link: unknown) => isObject(link)
      && isText(link.url) && /^https?:\/\//i.test(link.url) && isText(link.title))
}

function validExtract(value: unknown) {
  return isObject(value) && isText(value.description) && Array.isArray(value.notes) && value.notes.every(isText)
    && ['title', 'publisher', 'date', 'model', 'caption', 'mime'].every(key => value[key] === undefined || isText(value[key]))
    && (value.thumb === undefined || (isText(value.thumb) && value.thumb.startsWith('data:image/jpeg;base64,')))
}

/** Only replay known action shapes. A backup must not introduce duplicate IDs or cyclic undo references. */
function validLog(data: unknown): data is Entry[] {
  if (!Array.isArray(data)) return false
  const ids = new Set<string>()
  return data.every((entry: unknown, index) => {
    if (!isObject(entry) || entry.id !== index + 1 || !isText(entry.initials) || !isText(entry.at)
      || !Number.isFinite(Date.parse(entry.at)) || !isObject(entry.act)) return false
    const a = entry.act
    const known = isText(a.reportId) && ids.has(a.reportId)
    switch (a.kind) {
      case 'file':
        return isText(a.label) && Array.isArray(a.reports) && a.reports.every((r: unknown) => {
          if (!isObject(r) || r.id !== reportId(ids.size + 1) || !isText(r.text) || !isText(r.source)
            || !isText(r.url) || (r.example !== undefined && typeof r.example !== 'boolean')
            || (r.extracted !== undefined && !validExtract(r.extracted))) return false
          ids.add(r.id)
          return true
        })
      case 'undo':
        return typeof a.target === 'number' && Number.isInteger(a.target) && a.target > 0 && a.target <= index
          && data[a.target - 1].act.kind !== 'undo'
      case 'remark':
        return known && Number.isInteger(a.sentence) && isText(a.was) && (a.speaker === undefined || isText(a.speaker))
          && isText(a.mark) && ['first', 'second', 'anon', 'none', 'not-claim', 'machine'].includes(a.mark)
      case 'confidence':
        return (known || a.reportId === undefined) && isText(a.level) && ['low', 'moderate', 'high'].includes(a.level)
      case 'verify':
        return known && isText(a.claim) && isText(a.model) && isObject(a.result) && validEvidence(a.result.claim)
          && Array.isArray(a.result.sources) && a.result.sources.every((s: unknown) => isObject(s) && isText(s.name) && validEvidence(s))
      case 'exclude':
      case 'restore':
        return known
      default:
        return false
    }
  })
}

function loadSaved(raw: string): CheckCase[] {
  const data: unknown = JSON.parse(raw)
  if (!Array.isArray(data) || !data.every((c: unknown) => isObject(c) && Number.isSafeInteger(c.id)
    && isText(c.name) && validLog(c.entries)) || new Set(data.map(c => c.id)).size !== data.length) {
    throw new Error('Invalid saved cases.')
  }
  return data
}

/** Read the old log once, without changing it. An empty v2 list means the user closed every case. */
export function loadCases(storage?: Store): Shelf {
  try {
    const store = storage ?? localStorage
    const snapshot = store.getItem(STORE)
    if (snapshot !== null) return { snapshot, cases: loadSaved(snapshot) }
    const entries: unknown = JSON.parse(store.getItem(LEGACY_STORE) ?? '[]')
    if (!validLog(entries)) throw new Error('Invalid previous log.')
    return { snapshot, cases: entries.length ? [{ id: 1, name: 'Previous case', entries }] : [] }
  } catch {
    return { snapshot: null, cases: [], warning: 'Saved cases could not be read. Export your work before leaving this tab.' }
  }
}

export function saveCases(previous: Shelf, cases: CheckCase[], storage?: Store): Shelf {
  if (previous.warning) return { ...previous, cases }
  try {
    const store = storage ?? localStorage
    if (store.getItem(STORE) !== previous.snapshot) {
      return { ...previous, cases, warning: 'Saved cases changed in another tab. Export this tab’s changes before reloading.' }
    }
    const snapshot = JSON.stringify(cases)
    store.setItem(STORE, snapshot)
    return { cases, snapshot }
  } catch {
    return { ...previous, cases, warning: 'Changes are only in this tab. Export your work before leaving.' }
  }
}

function report(value: unknown, index: number): NewReport {
  const input = isText(value) ? { text: value } : value
  const label = 'Report ' + (index + 1)
  if (!isObject(input) || !isText(input.text) || !input.text.trim()) throw new Error(label + ' needs text.')
  if (input.text.length > 32000) throw new Error(label + ' exceeds 32,000 characters.')
  const source = input.source ?? ''
  const url = input.url ?? ''
  if (!isText(source) || source.length > 200) throw new Error(label + ' needs a source name of up to 200 characters.')
  if (!isText(url) || url.length > 2048) throw new Error(label + ' needs an address of up to 2,048 characters.')
  return { text: input.text, source: source.trim() || NO_SOURCE, url: url.trim(), ...(input.example === true && { example: true }) }
}

function reportsFrom(data: unknown): NewReport[] {
  if (!Array.isArray(data) || data.length < 1 || data.length > 60) throw new Error('Provide 1 to 60 reports.')
  const reports = data.map(report)
  if (reports.reduce((total, r) => total + r.text.length, 0) > 64000) throw new Error('Use at most 64,000 characters of report text.')
  return reports
}

/** A single article can contain paragraphs. Split only when the analyst opts in. */
export function pasteReports(text: string, multiple: boolean, source = '', url = '') {
  if (!text.trim()) throw new Error('Paste a report to begin.')
  if (!multiple) return reportsFrom([{ text, source, url }])
  const reports: string[] = []
  let current = ''
  for (const line of text.match(/[^\r\n]*(?:\r\n?|\n|$)/g) ?? []) {
    if (!line) continue
    if (!line.trim() || /^-{3,}$/.test(line.trim())) {
      if (current) reports.push(current.replace(/(?:\r\n?|\n)$/, ''))
      current = ''
    } else current += line
  }
  if (current) reports.push(current)
  return reportsFrom(reports)
}

function recordsOf(entries: Entry[]) {
  return derive(entries).reports.map(({ text, source, url, example }) => ({
    text, ...(source !== NO_SOURCE && { source }), ...(url && { url }), ...(example && { example }),
  }))
}

/** Plain records also work in Registry. Check backups include the analyst's complete undo history. */
export function exportCase(data: CaseData) {
  return JSON.stringify({ name: data.name, records: recordsOf(data.entries), history: data.entries }, null, 2)
}

export function importCase(text: string): CaseData {
  if (text.length > FILE_LIMIT || new TextEncoder().encode(text).length > FILE_LIMIT) throw new Error('Choose a JSON file up to 1 MB.')
  let input: unknown
  try { input = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { throw new Error('Check the JSON quotes, commas and brackets.') }
  if (!isObject(input)) throw new Error('Provide a JSON object with a records list.')
  const name = input.name ?? ''
  if (!isText(name) || name.length > 100) throw new Error('Use a case name of up to 100 characters.')
  if (input.history !== undefined) {
    if (!validLog(input.history)) throw new Error('The saved Check history is invalid.')
    const records = recordsOf(input.history)
    if (JSON.stringify(records) !== JSON.stringify(input.records)) {
      throw new Error('The reports differ from the saved history. Remove the history field to import edited reports.')
    }
    return { name: caseName(name), entries: input.history }
  }
  return { name: caseName(name), entries: fileReports([], reportsFrom(input.records), 'imported from JSON').entries }
}
