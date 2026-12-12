import { blank, capacity, makeReport, type Report, type Submission } from './records'

export const caseByteLimit = 4 * 1024 * 1024
const tooLarge = 'Keep the input within 4 MiB.'
const fields = Object.keys(blank)
const unsafeScheme = /^\s*(?:data|javascript|vbscript|file):/i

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

export function parseText(raw: string, time = new Date()): Report[] {
  checkSize(raw)
  if (!raw.trim()) throw new Error('Paste a report or choose a file.')
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const reports: Report[] = []
  let text: string[] = []
  function finish() {
    if (!text.length) return
    const id = reports.length + 1
    if (id > capacity) throw new Error('Use at most ' + capacity + ' reports.')
    reports.push(makeReport({ ...blank, channel: 'Other', text: text.join('\n') }, id, time))
    text = []
  }
  for (const line of lines) {
    if (!line.trim() || /^-{3,}$/.test(line.trim())) finish()
    else text.push(line)
  }
  finish()
  if (!reports.length) throw new Error('Paste a report between the separators.')
  return reports
}

export function parseCase(raw: string, time = new Date()): Report[] {
  checkSize(raw)
  if (!raw.trim()) throw new Error('Choose a file or paste a JSON array of reports.')
  let rows: unknown
  try {
    rows = JSON.parse(raw)
  } catch {
    throw new Error('Invalid JSON. Check the brackets, commas and double quotes.')
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > capacity) {
    throw new Error('Use a JSON array of 1 to ' + capacity + ' reports.')
  }
  const ids = new Set<number>()
  return rows.map((row: unknown, index) => {
    try {
      return readRow(row, ids, time)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid report.'
      throw new Error('Report ' + (index + 1) + '. ' + message)
    }
  })
}
