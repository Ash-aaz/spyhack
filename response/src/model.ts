import type { CaseFile } from './files'
import { invalidText, type Report } from './records'
import { priorities, type Priority } from './rules'
import { checkWording } from './warning'

type Source = { report: Report, quote: string }
type Match = { here: Source, other: Source, file: CaseFile, reason: string }
export interface Suggestions {
  links: Match[]
  urgency?: Source & { level: Priority, reason: string }
  warning?: Source & { text: string }
}

export function reviewInput(file: CaseFile, files: CaseFile[]) {
  const others = files.filter(f => f !== file).flatMap(f => f.reports)
  const reports = [...file.reports, ...others].slice(0, 80)
  return {
    task: 'response',
    focusIds: file.reports.slice(0, 80).map(r => r.id),
    records: reports.map(({ id, text }) => ({ id, text })),
  }
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function plain(value: unknown, max = 300) {
  return typeof value === 'string' && value.length <= max && !invalidText(value) ? value.trim() : ''
}

// The server checks sources too. Recheck against the original reports in this tab.
export function readSuggestions(raw: unknown, file: CaseFile, files: CaseFile[]): Suggestions {
  const body = object(raw)
  const result = object(body.result)
  if (body.ok !== true || body.task !== 'response' || !Array.isArray(result.links)) {
    throw new Error('The service did not return a usable review.')
  }
  const allowed = new Set(reviewInput(file, files).records.map(r => r.id))
  function cite(id: unknown, value: unknown, scope: CaseFile): Source | undefined {
    const report = scope.reports.find(r => r.id === id)
    const quote = plain(value, 320)
    if (report && allowed.has(report.id) && quote.length >= 3 && report.text.includes(quote)) return { report, quote }
  }
  const suggestions: Suggestions = { links: [] }
  const u = object(result.urgency)
  const level = priorities.find(p => p === u.level)
  const cause = cite(u.id, u.quote, file)
  if (cause && level) suggestions.urgency = { ...cause, level, reason: plain(u.reason) }
  const w = object(result.warning)
  const source = cite(w.id, w.quote, file)
  const text = plain(w.text, 1200)
  if (source && text && !checkWording(file, text)) suggestions.warning = { ...source, text }
  for (const row of result.links.slice(0, 5)) {
    const pair = object(row)
    const forward = file.reports.some(r => r.id === pair.from)
    const id = forward ? pair.to : pair.from
    const target = files.find(f => f !== file && f.reports.some(r => r.id === id))
    if (!target || suggestions.links.some(l => l.file === target)) continue
    const here = cite(forward ? pair.from : pair.to, forward ? pair.quote_from : pair.quote_to, file)
    const other = cite(id, forward ? pair.quote_to : pair.quote_from, target)
    if (here && other) suggestions.links.push({ here, other, file: target, reason: plain(pair.reason) })
  }
  return suggestions
}

export async function askGemini(file: CaseFile, files: CaseFile[], signal: AbortSignal) {
  const reply = await fetch('/api/model/', {
    method: 'POST', signal, redirect: 'error', credentials: 'omit', mode: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reviewInput(file, files)),
  })
  const body = object(await reply.json())
  if (!reply.ok || body.ok !== true) {
    const error = new Error(plain(body.reason, 250) || 'Gemini could not complete this review.')
    error.name = 'ReviewError'
    throw error
  }
  return readSuggestions(body, file, files)
}
