import { blank, capacity, makeReport, type Report, type Submission } from './records'

export const caseByteLimit = 4 * 1024 * 1024
const pdfByteLimit = 3 * 1024 * 1024
const tooLarge = 'Keep the input within 4 MiB.'
const fields = Object.keys(blank)
const unsafeScheme = /^\s*(?:data|javascript|vbscript|file):/i

export function isPdf(file: File) {
  return /\.pdf$/i.test(file.name) || file.type === 'application/pdf'
}

// Only a deliberately chosen PDF uses the server. Text and JSON stay local.
export async function readPdf(file: File, signal: AbortSignal) {
  if (file.size > pdfByteLimit) throw new Error('Choose a PDF up to 3 MiB.')
  if (await file.slice(0, 5).text() !== '%PDF-') throw new Error('Choose a valid PDF file.')
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = reader.onabort = () => reject(new Error('Could not read the PDF. Choose it again.'))
    reader.readAsDataURL(file)
  })
  const reply = await fetch('/api/model/', {
    method: 'POST', mode: 'same-origin', credentials: 'omit', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'extract', media: { mime_type: 'application/pdf', data } }),
  }).catch(() => undefined)
  if (!reply) throw new Error('The PDF reader is unavailable. Paste the report text instead.')
  const body = await reply.json().catch(() => undefined)
  if (!reply.ok || body?.ok !== true || body.task !== 'extract') {
    throw new Error(typeof body?.reason === 'string' && body.reason.trim()
      ? body.reason.slice(0, 300) : 'The PDF reader is unavailable. Paste the report text instead.')
  }
  const text = body.result?.text
  if (typeof text !== 'string' || !text.trim()) throw new Error('No text found. For a scanned PDF, paste the text instead.')
  return text
}

export async function readCaseFile(file: File): Promise<string> {
  if (!/\.(json|txt)$/i.test(file.name) || !['', 'application/json', 'text/plain'].includes(file.type)) {
    throw new Error('Choose a .json or .txt file.')
  }
  if (file.size > caseByteLimit) throw new Error(tooLarge)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  } catch {
    throw new Error('Could not read the file. Choose a UTF-8 file.')
  }
}

function readRow(value: unknown, ids: Set<number>, time: Date): Report {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Each report must be a JSON object.')
  }
  if (Object.keys(value).some(key => key !== 'id' && !Object.hasOwn(blank, key))) {
    throw new Error('Remove fields outside the report format.')
  }
  const row = value as Record<string, unknown>
  const id = row.id
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 999) {
    throw new Error('Use an integer id from 1 to 999.')
  }
  if (ids.has(id)) throw new Error('Duplicate id ' + id + '. Give each report a unique id.')
  ids.add(id)
  for (const key of fields) {
    if (!Object.hasOwn(row, key) || typeof row[key] !== 'string') {
      throw new Error('Supply ' + key + ' as a string.')
    }
  }
  // The same intake validator checks the enums, lengths and hidden characters.
  // Only makeReport's explicit field list can enter the desk.
  const report = makeReport(value as Submission, id, time)
  if (unsafeScheme.test(report.sender) || unsafeScheme.test(report.destination)) {
    throw new Error('Remove unsafe address schemes from sender and destination.')
  }
  return report
}

function checkSize(raw: string) {
  if (raw.length > caseByteLimit || new TextEncoder().encode(raw).byteLength > caseByteLimit) {
    throw new Error(tooLarge)
  }
}

function textRows(raw: string) {
  const rows: string[] = []
  let lines: string[] = []
  function finish() {
    if (lines.length) rows.push(lines.join('\n'))
    lines = []
  }
  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (!line.trim() || /^-{3,}$/.test(line.trim())) finish()
    else lines.push(line)
  }
  finish()
  if (!rows.length) throw new Error('Paste a report between the separators.')
  return rows
}

function jsonRows(raw: string): unknown[] {
  let rows: unknown
  try {
    rows = JSON.parse(raw)
  } catch {
    throw new Error('Invalid JSON. Check the brackets, commas and double quotes.')
  }
  if (!Array.isArray(rows) || !rows.length) throw new Error('Use a JSON array containing at least one report.')
  return rows
}

// A new case gets a review before anything is saved. Restoring a saved case
// must remain all-or-nothing so decisions keep their original report IDs.
export function reviewImport(raw: string, json: boolean, time = new Date()) {
  checkSize(raw)
  if (!raw.trim()) throw new Error('Paste a report or choose a file.')
  const rows = json ? jsonRows(raw) : textRows(raw)
  const ids = new Set<number>()
  const reports: Report[] = []
  const errors: string[] = []
  let invalid = 0
  let index = 0
  for (; index < rows.length && reports.length < capacity; index++) {
    try {
      const row = rows[index]
      reports.push(json ? readRow(row, ids, time) :
        makeReport({ ...blank, channel: 'Other', text: String(row) }, reports.length + 1, time))
    } catch (error) {
      invalid++
      if (errors.length < 10) {
        errors.push('Report ' + (index + 1) + '. ' + (error instanceof Error ? error.message : 'Invalid report.'))
      }
    }
  }
  const extra = rows.length - index
  const rest = !extra ? '' : json ? JSON.stringify(rows.slice(index)) : rows.slice(index).join('\n\n')
  return { reports, invalid, errors, extra, rest }
}

function parseAll(raw: string, json: boolean, time: Date) {
  const result = reviewImport(raw, json, time)
  if (result.invalid) throw new Error(result.errors[0])
  if (result.extra) throw new Error('Use at most ' + capacity + ' reports per case.')
  return result.reports
}

export function parseText(raw: string, time = new Date()) {
  return parseAll(raw, false, time)
}

export function parseCase(raw: string, time = new Date()) {
  return parseAll(raw, true, time)
}
