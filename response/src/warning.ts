import { levelOf, type CaseFile } from './files'
import { invalidText } from './records'
import { assess, destination, mailbox } from './rules'

export function defang(value: string) {
  return value.replaceAll('.', '[.]').replaceAll('@', '[@]').replaceAll(':', '[:]')
}

export interface Indicator {
  kind: 'Sender' | 'Host'
  value: string
  refs: string[]
}

export function indicators(file: CaseFile): Indicator[] {
  const rows = new Map<string, Indicator>()
  function add(kind: Indicator['kind'], value: string, id: string) {
    if (!value) return
    const row = rows.get(value)
    if (row) row.refs.push(id)
    else rows.set(value, { kind, value: defang(value), refs: [id] })
  }
  for (const report of file.reports) {
    add('Sender', mailbox(report.sender), report.id)
    add('Host', destination(report.destination), report.id)
  }
  return [...rows.values()]
}

// No message body, path, untrusted subject or instruction is interpolated into
// the staff copy. Each factual line has an attached, immutable source list.
export function template(file: CaseFile): string {
  const { report } = assess(file.reports)
  const host = destination(report.destination)
  const clue = host ? `A member of staff reported a message referring to ${defang(host)}.` : 'A member of staff reported a message for review.'
  const action = report.impact === 'paid' || report.impact === 'shared'
    ? 'If you sent money or shared details, contact the service desk immediately.'
    : 'If you have already acted on the message, contact the service desk.'
  return `${clue} We have not confirmed that the message is genuine.\n\nBefore you act, contact the team named in the message using the staff directory. ${action}`
}

export function warningText(file: CaseFile) {
  return file.draft ?? template(file)
}

export const warningLimit = 1200
export function checkWording(file: CaseFile, text: string): string | undefined {
  if (text.length > warningLimit) return `Shorten the warning to ${warningLimit} characters.`
  if (invalidText(text) || !/[\p{L}\p{N}]/u.test(text)) return 'Use ordinary text for the warning. Remove hidden controls.'
  if (/(?:\w+:\/\/|@|[\p{L}\p{N}]\.[\p{L}\p{N}]|(?:mailto|tel|data|javascript):)/iu.test(text.replaceAll('[@]', ''))) {
    return 'Remove addresses and links. Use the bracketed indicators below.'
  }
  // Mask only complete reported indicators. A host label can look like an ID,
  // but a separate reference to the same number must still be validated.
  const prose = indicators(file).reduce((s, row) => s.replaceAll(row.value.toLowerCase(), ' '), text.toLowerCase())
  const known = new Set(file.reports.map(r => r.id))
  const unknown = (prose.toUpperCase().match(/\bR-\d+\b/g) || []).find(ref => !known.has(ref))
  if (unknown) return `${unknown} is outside this file. Check the citations.`
}

const banner = 'FICTIONAL EXERCISE'
export function warningCopy(file: CaseFile) {
  return [
    banner, `Staff warning / ${file.id} / ${levelOf(file)}`,
    file.approved ? `Reviewed locally ${file.approved}` : 'DRAFT / for review only',
    '', warningText(file), '',
    'Reports on file / ' + file.reports.map(r => r.id).join(', '),
    file.modelSource ? 'Gemini draft / ' + file.modelSource.reportId : file.draft ? 'Analyst wording' : 'Machine draft', banner,
  ].join('\n')
}

export function indicatorCopy(file: CaseFile) {
  const rows = indicators(file)
  return [
    banner, `${file.id} / Reported indicators / unverified`,
    ...rows.map(row => `${row.kind}  ${row.value}  (${row.refs.join(', ')})`),
    ...(rows.length ? [] : ['[no recognised sender or host]']),
    'For human review only. No blocking action taken.', banner,
  ].join('\n')
}
