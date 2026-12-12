import { impacts, type Report, type Submission } from './records'

export const priorities = ['Immediate', 'Priority', 'Routine'] as const
export type Priority = typeof priorities[number]
export type Mark = 'sender' | 'destination' | 'wording'
export const labels: Record<Mark, string> = {
  sender: 'Same sender', destination: 'Same host', wording: 'Similar wording',
}

// Conservative handling of declared fields. Parsing does not make a request.
// No expansion of shortened URLs, mailbox aliases, shared domains or redirects.
function host(value: string): string {
  const name = value.toLowerCase().replace(/\.$/, '')
  const parts = name.split('.')
  if (name.length > 253 || parts.length < 2 || !/^[a-z]{2,63}$/.test(parts.at(-1)!)) return ''
  return parts.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part)) ? name : ''
}

export function mailbox(value: string): string {
  const parts = value.trim().split('@')
  const local = parts[0]
  if (parts.length !== 2 || !/^[a-zA-Z0-9_+.-]{1,64}$/.test(local) || /^\.|\.\.|\.$/.test(local)) return ''
  const domain = host(parts[1])
  return domain ? local + '@' + domain : ''
}

// Keep the reported value intact. Only the comparison key folds case or removes
// telephone formatting. Never infer a country code or match a number by suffix.
export function senderKey(value: string): string {
  const address = mailbox(value)
  if (address) return address.toLowerCase()
  const raw = value.trim()
  if (!/^\+?[\d ().-]+$/.test(raw) || /^\d{4}-\d{2}-\d{2}$/.test(raw)) return ''
  const number = raw.replace(/[ ().-]/g, '')
  return /^\+?\d{7,15}$/.test(number) ? number : ''
}

export function destination(value: string): string {
  const raw = value.trim()
  if (/\s|\\/.test(raw)) return ''
  const authority = raw.replace(/^https?:\/\//i, '').split(/[/?#]/, 1)[0]
  return host(authority)
}

function words(report: Submission): Set<string> {
  const phrase = report.subject.trim() || report.text
  return new Set((phrase.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(w => w.length >= 3).slice(0, 40))
}

export function signals(report: Submission) {
  return { sender: senderKey(report.sender), destination: destination(report.destination), words: words(report) }
}

type Signals = ReturnType<typeof signals>

export function compare(a: Signals, b: Signals): Mark[] {
  const shared: Mark[] = []
  if (a.sender && a.sender === b.sender) shared.push('sender')
  if (a.destination && a.destination === b.destination) shared.push('destination')
  let common = 0
  for (const word of a.words) if (b.words.has(word)) common++
  const union = a.words.size + b.words.size - common
  if (common >= 3 && 3 * common >= 2 * union) shared.push('wording')
  return shared
}

// Reuse parsed fields within one batch. A later edit or reset starts afresh.
export function batchMatcher() {
  const cache = new Map<Submission, Signals>()
  function read(input: Submission) {
    const cached = cache.get(input)
    if (cached) return cached
    const parsed = signals(input)
    cache.set(input, parsed)
    return parsed
  }
  return (a: Submission, b: Submission) => compare(read(a), read(b))
}

export interface Reason {
  level: Priority
  report: Report
  text: string
  cue: string
}

// Free text can raise a question. Only a separately recorded staff action
// can trigger the highest automatic urgency. Repetition has no weight.
const sensitive = /\b(bank (?:details|account)|payment|pass(?:word|code)s?|verification code|sign[- ]in|transfer|collection fee|invoice)\b/i
export function reason(report: Report): Reason {
  const action = impacts[report.impact]
  if (report.impact === 'shared' || report.impact === 'paid') {
    return { level: 'Immediate', report, text: action, cue: 'Reported staff action' }
  }
  if (report.impact === 'opened') {
    return { level: 'Priority', report, text: action, cue: 'Reported staff action' }
  }
  const term = (report.subject + '\n' + report.text).match(sensitive)?.[0]
  if (term) return { level: 'Priority', report, text: `Mentions “${term}”`, cue: 'Text cue only' }
  return { level: 'Routine', report, text: 'No escalation cue found', cue: 'Check context' }
}

export function assess(reports: Report[]): Reason {
  if (!reports.length) throw new Error('A file needs at least one report.')
  return reports.map(reason).sort((a, b) =>
    priorities.indexOf(a.level) - priorities.indexOf(b.level)
    || Number(a.report.impact === 'unknown') - Number(b.report.impact === 'unknown')
    || a.report.id.localeCompare(b.report.id)
  )[0]
}
