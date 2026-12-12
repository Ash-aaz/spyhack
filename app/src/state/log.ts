import type { Assessment, CaseFile, Item, Level } from '../engine/types'
import { assess } from '../engine/assess'
import { draftBrief, type Paragraph } from '../engine/brief'

/** One analyst action. The log is append-only: undoing adds a line, it never removes one. */
export type Act =
  | { kind: 'exclude'; itemId: string }
  | { kind: 'restore'; itemId: string }
  | { kind: 'add'; items: Item[]; label: string }
  | { kind: 'confidence'; claimId: string; claimShort: string; level: Level }
  | { kind: 'edit'; key: string; heading: string; text: string; base: string }
  | { kind: 'discard-edit'; key: string; heading: string }
  | { kind: 'approve'; signature: string }
  | { kind: 'undo'; target: number }

export interface Entry {
  id: number
  /** ISO 8601, UTC. */
  at: string
  initials: string
  act: Act
}

export interface Derived {
  items: Item[]
  excluded: Set<string>
  /** When and by whom each excluded item was excluded. */
  exclusions: Record<string, { at: string; initials: string }>
  analystConfidence: Record<string, Level>
  edits: Record<string, { text: string; base: string }>
  approval?: { at: string; initials: string; signature: string; bases: Record<string, string> }
  undone: Set<number>
}

/** Replay the log. Entries that a later entry undid are skipped. */
export function derive(caseFile: CaseFile, entries: Entry[]): Derived {
  const undone = new Set<number>()
  for (const e of entries) if (e.act.kind === 'undo') undone.add(e.act.target)
  const d: Derived = { items: [...caseFile.items], excluded: new Set(), exclusions: {}, analystConfidence: {}, edits: {}, undone }
  for (const e of entries) {
    if (undone.has(e.id)) continue
    const a = e.act
    switch (a.kind) {
      case 'exclude':
        d.excluded.add(a.itemId)
        d.exclusions[a.itemId] = { at: e.at, initials: e.initials }
        break
      case 'restore':
        d.excluded.delete(a.itemId)
        delete d.exclusions[a.itemId]
        break
      case 'add':
        d.items.push(...a.items)
        // A record filed now cannot carry an exclusion made before it existed.
        for (const i of a.items) {
          d.excluded.delete(i.id)
          delete d.exclusions[i.id]
        }
        break
      case 'confidence':
        d.analystConfidence[a.claimId] = a.level
        break
      case 'edit':
        d.edits[a.key] = { text: a.text, base: a.base }
        break
      case 'discard-edit':
        delete d.edits[a.key]
        break
      case 'approve':
        // Reconstruct the templates reviewed at approval from saved edits alone.
        d.approval = {
          at: e.at, initials: e.initials, signature: a.signature,
          bases: Object.fromEntries(Object.entries(d.edits).map(([key, edit]) => [key, edit.base])),
        }
        break
      case 'undo':
        break
    }
  }
  return d
}

export interface View {
  derived: Derived
  assessment: Assessment
  /** The template brief before analyst edits. */
  draft: Paragraph[]
  /** The brief as it stands: analyst edits replace template paragraphs. */
  brief: (Paragraph & { edited: boolean; stale: boolean })[]
  signature: string
  review: { required: boolean; missing: string[]; excluded: string[] }
  approved: boolean
}

export const citationPattern = /(\bE-\d{3,}\b)/g

/** Test the editor and the saved brief against exactly the same record set. */
export function checkCitations(derived: Derived, paragraphs: { text: string; template: string }[]) {
  const ids = new Set(derived.items.map(item => item.id))
  const missing = new Set<string>()
  const excluded = new Set<string>()
  for (const { text, template } of paragraphs) {
    for (const id of text.match(citationPattern) ?? []) if (!ids.has(id)) missing.add(id)
    if (!derived.excluded.size || text === template) continue
    // The template itself explains exclusions. Check only the analyst's additions,
    // including a second citation to an ID already mentioned in that explanation.
    const additions = template.split('\n').reduce((rest, line) => rest.replace(line, ' '), text)
    for (const id of additions.match(citationPattern) ?? []) if (derived.excluded.has(id)) excluded.add(id)
  }
  return { missing: [...missing], excluded: [...excluded] }
}

export function view(caseFile: CaseFile, entries: Entry[]): View {
  const derived = derive(caseFile, entries)
  const assessment = assess({ caseFile, items: derived.items, excluded: derived.excluded, analystConfidence: derived.analystConfidence })
  const draft = draftBrief(caseFile, derived.items, assessment)
  const brief = draft.map((p) => {
    const edit = derived.edits[p.key]
    return edit ? { ...p, text: edit.text, edited: true, stale: edit.base !== p.text } : { ...p, edited: false, stale: false }
  })
  const signature = brief.map((p) => p.text).join('\n\n')
  const issues = checkCitations(derived, brief.map((p, i) => ({ text: p.text, template: draft[i].text })))
  const required = brief.some(p => p.stale) || issues.missing.length > 0 || issues.excluded.length > 0
  const { approval, edits } = derived
  const approved = !required && approval?.signature === signature
    && brief.every(p => approval.bases[p.key] === edits[p.key]?.base)
  return { derived, assessment, draft, brief, signature, review: { ...issues, required }, approved }
}

/** The view before the most recent entry, for strike-and-retype change marks. */
export function previousView(caseFile: CaseFile, entries: Entry[]): View | undefined {
  return entries.length ? view(caseFile, entries.slice(0, -1)) : undefined
}

export function describe(act: Act, entries: Entry[]): string {
  switch (act.kind) {
    case 'exclude':
      return `Excluded ${act.itemId} from assessment.`
    case 'restore':
      return `Restored ${act.itemId} to assessment.`
    case 'add': {
      const ids = act.items.map((i) => i.id)
      return ids.length === 1 ? `Added ${ids[0]}, ${act.label}.` : `Added ${ids[0]} to ${ids[ids.length - 1]}, ${act.label}.`
    }
    case 'confidence':
      return `Set confidence in "${act.claimShort}" to ${act.level}.`
    case 'edit':
      return `Edited brief paragraph "${act.heading}".`
    case 'discard-edit':
      return `Discarded edit to brief paragraph "${act.heading}".`
    case 'approve':
      return 'Approved brief.'
    case 'undo': {
      const target = entries.find((e) => e.id === act.target)
      return target ? `Undid: ${describe(target.act, entries)}` : 'Undid an earlier action.'
    }
  }
}

/** The next free evidence ID after every item in the case and the log. */
export function nextId(items: Item[], reserved: string[] = []): number {
  const nums = [...items.map((i) => i.id), ...reserved].map((id) => Number(id.replace(/\D/g, ''))).filter((n) => !Number.isNaN(n))
  return Math.max(0, ...nums) + 1
}

/** Every evidence ID the session has issued, including additions that were later undone. IDs are never reused. */
export function issuedIds(entries: Entry[]): string[] {
  return entries.flatMap((e) => (e.act.kind === 'add' ? e.act.items.map((i) => i.id) : []))
}

export const evidenceId = (n: number) => `E-${String(n).padStart(3, '0')}`
