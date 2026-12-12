import { RELIABILITY_WORDS, TYPE_WORDS } from '../engine/dtg'
import { informationGrades } from './grades'
import { describe, type Entry, type View } from './log'

// Quote every line of submitted material so it stays distinct from the log and approval.
const quote = (text: string) => text.replace(/\r\n?|\u2028|\u2029/g, '\n').split('\n').map(line => '> ' + line).join('\n')
const single = (text: string) => text.replace(/\s+/g, ' ').trim()

export function handover(name: string, current: View, entries: Entry[]): string {
  const { approved, brief, derived, review } = current
  const { approval, items, file, excluded, unverified, grades, undone } = derived
  const status = approved && approval
    ? 'Approved locally by ' + single(approval.initials) + ' at ' + approval.at
    : review.required ? 'DRAFT / Review required before approval' : 'DRAFT / Awaiting analyst approval'
  const lines = [
    'ECHO Registry / FICTIONAL EXERCISE',
    single(name),
    status,
    'From ' + single(file.from) + ' to ' + single(file.to),
    'Urgency ' + file.urgency,
    single(file.question), '',
  ]
  for (const p of brief) {
    lines.push(p.heading + (p.edited ? ' (analyst edit)' : '') + (p.stale ? ' [evidence changed]' : ''), quote(p.text), '')
  }
  if (review.missing.length) lines.push('Missing citations: ' + review.missing.join(', '))
  if (review.excluded.length) lines.push('Excluded citations to review: ' + review.excluded.join(', '))
  if (review.unverified.length) lines.push('Unverified citations to review: ' + review.unverified.join(', '))
  lines.push('Evidence list', 'Grades record an assessment. They do not verify a claim.', '')
  for (const item of items) {
    const info = grades.get(item.id)?.information
    const reliability = item.source.reliability
    const flags = [excluded.has(item.id) && 'excluded', unverified.has(item.id) && 'unverified'].filter(Boolean)
    lines.push(
      [item.id, TYPE_WORDS[item.type], single(item.source.name), item.time || 'Undated', ...flags].join(' / '),
      'Source reliability: ' + (reliability === 'unknown' ? 'ungraded' : reliability + ', ' + RELIABILITY_WORDS[reliability]),
      'Information credibility: ' + (info ? info + ', ' + informationGrades[info] : 'ungraded'),
    )
    if (item.url) lines.push('Filed address: ' + single(item.url))
    lines.push(quote(item.text), '')
  }
  lines.push('Analyst log')
  if (!entries.length) lines.push('No actions recorded.')
  for (const entry of entries) {
    const action = describe(entry.act, entries)
    lines.push([String(entry.id), entry.at, single(entry.initials), (undone.has(entry.id) ? '[undone] ' : '') + single(action)].join(' / '))
  }
  lines.push('', 'End of handover / ' + status, '')
  return lines.join('\n')
}

export function downloadBrief(name: string, current: View, entries: Entry[]) {
  const contents = handover(name, current, entries)
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  const slug = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  link.download = 'echo-brief-' + (slug || 'case') + (current.approved ? '-approved' : '-draft') + '.txt'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
