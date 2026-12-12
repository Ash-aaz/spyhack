import { group, levelOf, linkKey, mergeReports, placement, rank, splitReports, type CaseFile } from './files'
import { capacity, dtg, invalidText, makeReport, serial, type Report, type Submission } from './records'
import { priorities, type Priority } from './rules'
import { checkWording, template, warningText } from './warning'

interface Snapshot {
  files: CaseFile[]
  selected: string
  keptApart: string[]
}

interface Entry {
  n: number
  when: string
  text: string
  undoOf?: number
}

interface Change {
  n: number
  before: Snapshot
}

export interface Desk extends Snapshot {
  nextFile: number
  nextReport: number
  history: Change[]
  log: Entry[]
}

export type Decision =
  | { kind: 'split', reportId: string }
  | { kind: 'merge', fileId: string }
  | { kind: 'rank', level?: Priority }

export type Action =
  | (Decision & { note: string })
  | { kind: 'add', input: Submission }
  | { kind: 'edit', text: string }
  | { kind: 'adopt', text: string, reportId: string, quote: string }
  | { kind: 'approve' }
  | { kind: 'keep-apart', fileId: string }
  | { kind: 'undo' }
  | { kind: 'select', id: string }

export function start(reports: Report[]): Desk {
  const files = group(reports)
  return {
    files, selected: rank(files)[0]?.id ?? '',
    nextFile: files.length + 1,
    nextReport: 1 + Math.max(0, ...reports.map(r => Number(r.id.slice(2)))),
    history: [], log: [], keptApart: [],
  }
}

function find(files: CaseFile[], id: string): CaseFile {
  const file = files.find(f => f.id === id)
  if (!file) throw new Error('Select a file from the current queue.')
  return file
}

export function total(files: CaseFile[]) {
  return files.reduce((n, file) => n + file.reports.length, 0)
}

export const reasonLimit = 220
export function checkNote(note: string) {
  if (!/[\p{L}\p{N}]/u.test(note) || invalidText(note) || note.length > reasonLimit) {
    return `Give a reason in plain text, up to ${reasonLimit} characters.`
  }
}

export function apply(desk: Desk, action: Action, now: Date): Desk {
  const { files, selected, history, log } = desk
  const n = log.length + 1
  const when = dtg(now)
  const fresh = serial('C', desk.nextFile)
  if (action.kind === 'select') return { ...desk, selected: find(files, action.id).id }
  if (action.kind === 'undo') {
    const change = history.at(-1)
    if (!change) return desk
    // Counters and the audit trail are deliberately outside the restored snapshot.
    const entry = { n, when, text: `Undid entry ${change.n}.`, undoOf: change.n }
    return { ...desk, ...change.before, history: history.slice(0, -1), log: [...log, entry] }
  }

  function save(text: string, next: CaseFile[], focus: string, newFile = false): Desk {
    return {
      files: next, selected: focus, nextFile: desk.nextFile + Number(newFile),
      nextReport: desk.nextReport + Number(action.kind === 'add'),
      keptApart: desk.keptApart,
      history: [...history.slice(-49), { n, before: { files, selected, keptApart: desk.keptApart } }],
      log: [...log, { n, when, text }],
    }
  }

  function replace(file: CaseFile) {
    return files.map(f => f.id === file.id ? file : f)
  }

  if (action.kind === 'add') {
    if (total(files) >= capacity) throw new Error('Register full. Undo an addition or reset the exercise.')
    const report = makeReport(action.input, desk.nextReport, now)
    const { target, reason } = placement(files, report)
    const id = target?.id ?? fresh
    const next = target ? replace({ ...target, reports: [...target.reports, report] })
      : [...files, { id, reports: [report] }]
    return save(`Filed ${report.id} in ${id}. ${reason}`, next, id, !target)
  }

  const file = find(files, selected)
  let note = ''
  if ('note' in action) {
    const error = checkNote(action.note)
    if (error) throw new Error(error)
    note = action.note.trim()
  }
  switch (action.kind) {
    case 'keep-apart': {
      const other = find(files, action.fileId)
      const key = linkKey(file, other)
      if (file === other || desk.keptApart.includes(key)) return desk
      const saved = save(`Kept ${selected} and ${other.id} separate.`, files, selected)
      return { ...saved, keptApart: [...desk.keptApart, key] }
    }
    case 'split': {
      const { report, remaining } = splitReports(file, action.reportId)
      const original = { id: selected, grouping: note, reports: remaining }
      const separate = { id: fresh, grouping: note, reports: [report] }
      return save(`Split ${report.id} from ${selected} into ${fresh}. ${note}`, [...replace(original), separate], fresh, true)
    }
    case 'merge': {
      const other = find(files, action.fileId)
      const reports = mergeReports(file, other)
      const merged = { id: selected, reports, grouping: note }
      return save(`Merged ${other.id} into ${selected}. ${note}`, replace(merged).filter(f => f !== other), selected)
    }
    case 'rank': {
      if (action.level && !priorities.includes(action.level)) throw new Error('Select an urgency from the list.')
      const override = action.level ? { level: action.level, note } : undefined
      const next = { ...file, override, approved: undefined }
      const verb = action.level ? 'Set' : 'Returned'
      return save(`${verb} ${selected} to ${levelOf(next)}. ${note}`, replace(next), selected)
    }
    case 'adopt': {
      const { text, reportId, quote } = action
      const report = file.reports.find(r => r.id === reportId)
      if (!report || quote.trim().length < 3 || quote.length > 320 || !report.text.includes(quote)) {
        throw new Error('Check the quotation against a report in this file.')
      }
      const error = checkWording(file, text)
      if (error) throw new Error(error)
      const next = { ...file, draft: text, modelSource: { reportId, quote }, approved: undefined }
      return save(`Used a Gemini draft for ${selected} citing ${reportId}. Awaiting approval.`, replace(next), selected)
    }
    case 'edit': {
      const error = checkWording(file, action.text)
      if (error) throw new Error(error)
      const value = action.text.trim()
      const draft = value === template(file) ? undefined : value
      if (draft === file.draft) return desk
      const verb = draft ? 'Edited the warning' : 'Restored the template'
      return save(`${verb} for ${selected}.`, replace({ ...file, draft, modelSource: undefined, approved: undefined }), selected)
    }
    case 'approve': {
      if (file.approved) return desk
      const error = checkWording(file, warningText(file))
      if (error) throw new Error(error)
      return save(`Approved the warning for ${selected} locally. Nothing sent.`, replace({ ...file, approved: when }), selected)
    }
  }
}
