import { serial, type Report, type Submission } from './records'
import { assess, batchMatcher, labels, mailbox, priorities, type Mark, type Priority } from './rules'

export interface CaseFile {
  id: string
  reports: Report[]
  grouping?: string
  override?: { level: Priority, note: string }
  draft?: string
  modelSource?: { reportId: string, quote: string }
  approved?: string
}

export function titleOf(file: CaseFile) {
  return file.reports.find(r => r.subject)?.subject || '[subject not given]'
}

export function levelOf(file: CaseFile) {
  return file.override?.level ?? assess(file.reports).level
}

// The decision preview and the saved file must use identical memberships.
export function splitReports(file: CaseFile, reportId: string) {
  const report = file.reports.find(r => r.id === reportId)
  if (!report || file.reports.length === 1) throw new Error('Choose a report from a file with at least two reports.')
  return { report, remaining: file.reports.filter(r => r !== report) }
}

export function mergeReports(file: CaseFile, other: CaseFile) {
  if (file.id === other.id) throw new Error('Choose a different file to merge.')
  return [...file.reports, ...other.reports].sort((a, b) => a.id.localeCompare(b.id))
}

export function orderFiles(files: CaseFile[]) {
  const urgency = files.map(file => {
    const reason = assess(file.reports)
    return { file, reason, level: file.override?.level ?? reason.level, title: titleOf(file) }
  }).sort((a, b) =>
    priorities.indexOf(a.level) - priorities.indexOf(b.level)
    || a.file.id.localeCompare(b.file.id)
  )
  // A stable sort keeps the urgency order for equal report counts.
  const volume = [...urgency].sort((a, b) => b.file.reports.length - a.file.reports.length)
  return { urgency, volume }
}

export type FileOrders = ReturnType<typeof orderFiles>
export type QueueEntry = FileOrders['urgency'][number]

export function rank(files: CaseFile[], byVolume = false) {
  const orders = orderFiles(files)
  return (byVolume ? orders.volume : orders.urgency).map(row => row.file)
}

// A bridge between two otherwise different files must never silently join them.
// The newcomer must match every member in exactly one eligible file.
export function placement(files: CaseFile[], report: Submission, match = batchMatcher()) {
  const matches = files.filter(file =>
    file.reports.every(member => match(report, member).length >= 2))
  if (!matches.length) return { target: undefined, reason: 'No file shares two marks with this report throughout.' }
  if (matches.length > 1) return { target: undefined, reason: 'More than one file matches. Review separately.' }
  const [target] = matches
  if (target.grouping || target.approved || target.override || target.draft) {
    return { target: undefined, reason: `${target.id} has an analyst decision. Review separately.` }
  }
  return { target, reason: `Two or more marks match each report in ${target.id}.` }
}

export function group(reports: Report[]): CaseFile[] {
  const files: CaseFile[] = []
  const match = batchMatcher()
  // A complete register has stable evidence IDs. Replay it in that order.
  for (const report of [...reports].sort((a, b) => a.id.localeCompare(b.id))) {
    const { target } = placement(files, report, match)
    if (target) target.reports.push(report)
    else files.push({ id: serial('C', files.length + 1), reports: [report] })
  }
  return files
}

export interface Link {
  file: CaseFile
  from: Report
  to: Report
  marks: Mark[]
  senderDomain?: string
}

export function linkReason(link: Link) {
  const reasons = link.marks.map(mark => labels[mark])
  if (link.senderDomain) reasons.push('Different mailboxes at ' + link.senderDomain)
  return reasons.join(', ') || 'No matching fields'
}

// A decision applies in both directions, only while the two memberships are unchanged.
export function linkKey(a: CaseFile, b: CaseFile) {
  return [a, b].map(f => f.reports.map(r => r.id).join(',')).sort().join('|')
}

// A link is an invitation to inspect two individual reports. It does not
// establish that a whole file belongs with another one.
function connection(selected: CaseFile, file: CaseFile, match: ReturnType<typeof batchMatcher>,
  domains: Map<Report, string | undefined>): Link {
  let best: Link | undefined
  for (const from of selected.reports) {
    for (const to of file.reports) {
      const marks = match(from, to)
      const domain = domains.get(from)
      const senderDomain = !marks.includes('sender') && domain === domains.get(to) ? domain : undefined
      if (!best || marks.length > best.marks.length
        || (marks.length === best.marks.length && senderDomain && !best.senderDomain)) {
        best = { file, from, to, marks, senderDomain }
      }
    }
  }
  if (!best) throw new Error('A file needs at least one report.')
  return best
}

export function alternatives(selected: CaseFile, files: CaseFile[]): Link[] {
  const match = batchMatcher()
  // A shared mail provider can prompt human review but never counts towards an automatic join.
  const domains = new Map(files.flatMap(f => f.reports.map(r => [r, mailbox(r.sender).split('@')[1]] as const)))
  return files.filter(file => file.id !== selected.id)
    .map(file => connection(selected, file, match, domains))
    .sort((a, b) => b.marks.length - a.marks.length
      || Number(!!b.senderDomain) - Number(!!a.senderDomain) || a.file.id.localeCompare(b.file.id))
}
