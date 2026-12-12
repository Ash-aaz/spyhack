import { serial, type Report } from './records'
import { assess, compare, matching, priorities, signals, type Mark, type Priority } from './rules'

export interface CaseFile {
  id: string
  reports: Report[]
  grouping?: string
  override?: { level: Priority, note: string }
  draft?: string
  approved?: string
}

export function titleOf(file: CaseFile) {
  return file.reports.find(r => r.subject)?.subject || '[subject not given]'
}

export function levelOf(file: CaseFile) {
  return file.override?.level ?? assess(file.reports).level
}

export function rank(files: CaseFile[], byVolume = false) {
  const rows = files.map(file => ({ file, level: levelOf(file) }))
  return rows.sort((a, b) =>
    (byVolume ? b.file.reports.length - a.file.reports.length : 0)
    || priorities.indexOf(a.level) - priorities.indexOf(b.level)
    || a.file.id.localeCompare(b.file.id)
  ).map(row => row.file)
}

// A bridge between two otherwise different files must never silently join them.
// The newcomer must match every member in exactly one eligible file.
export function placement(files: CaseFile[], report: Report) {
  const keys = signals(report)
  const matches = files.filter(file =>
    file.reports.every(member => compare(keys, signals(member)).length >= 2))
  const target = matches.length === 1 ? matches[0] : undefined
  const held = target && (target.grouping || target.approved || target.override || target.draft)
  if (held) return { target: undefined, reason: `${target!.id} has an analyst decision. Review separately.` }
  if (!target) return {
    target: undefined, reason: matches.length
      ? 'More than one file matches. Review separately.'
      : 'No file shares two marks with this report throughout.',
  }
  return { target, reason: `Two or more marks match each report in ${target.id}.` }
}

export function group(reports: Report[]): CaseFile[] {
  const files: CaseFile[] = []
  // A complete register has stable evidence IDs. Replay it in that order.
  for (const report of [...reports].sort((a, b) => a.id.localeCompare(b.id))) {
    const { target } = placement(files, report)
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
}

// A link is an invitation to inspect two individual reports. It does not
// establish that a whole file belongs with another one.
export function connection(selected: CaseFile, file: CaseFile): Link {
  let best: Link | undefined
  for (const from of selected.reports) {
    for (const to of file.reports) {
      const marks = matching(from, to)
      if (!best || marks.length > best.marks.length) best = { file, from, to, marks }
    }
  }
  return best!
}

export function alternatives(selected: CaseFile, files: CaseFile[]): Link[] {
  return files.filter(file => file.id !== selected.id)
    .map(file => connection(selected, file))
    .sort((a, b) => b.marks.length - a.marks.length || a.file.id.localeCompare(b.file.id))
}

export function commonMarks(file: CaseFile): Mark[] {
  const [first, ...rest] = file.reports
  if (!rest.length) return []
  const base = signals(first)
  const all = rest.map(signals)
  const shared = compare(base, base)
  return shared.filter(mark => all.every(keys => compare(base, keys).includes(mark)))
}
