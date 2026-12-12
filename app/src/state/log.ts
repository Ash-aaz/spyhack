import type { Assessment, CaseFile, Item, Level, ReviewDecision } from '../engine/types'
import { assess, isFirstHand, matchClaims } from '../engine/assess'
import { draftBrief, type Paragraph } from '../engine/brief'
import { rebuildClaims, type CustomInput } from '../case/custom'
import { asReviewedLink, validLink, type LinkSuggestion } from '../case/suggestions'
import { validGrade, type RecordGrade } from './grades'

/** One analyst action. The log is append-only: undoing adds a line, it never removes one. */
export type Act =
  | ({ kind: 'grade'; itemId: string } & RecordGrade)
  | { kind: 'claims'; claims: NonNullable<CustomInput['claims']>; question: string; suggestion?: string }
  | { kind: 'model'; key: string; label: string; accepted: boolean; link?: LinkSuggestion }
  | { kind: 'first-hand'; itemId: string; value: boolean }
  | { kind: 'exclude'; itemId: string }
  | { kind: 'restore'; itemId: string }
  | { kind: 'add'; items: Item[]; label: string }
  | { kind: 'review'; itemId: string; claimId: string; claimShort: string; decision: ReviewDecision; label: string }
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
  /** A decision must not transfer to a different definition of C1 after an undo. */
  claimVersion?: number
}

export interface Derived {
  file: CaseFile
  claimVersion: number
  decisions: Map<string, boolean>
  acceptedLinks: LinkSuggestion[]
  items: Item[]
  grades: Map<string, RecordGrade>
  /** Typed first-hand records still awaiting a decision on every matched claim. */
  unverified: Set<string>
  excluded: Set<string>
  /** When and by whom each excluded item was excluded. */
  exclusions: Record<string, { at: string; initials: string }>
  analystConfidence: Record<string, Level>
  edits: Record<string, { text: string; base: string }>
  approval?: { at: string; initials: string; signature: string }
  undone: Set<number>
}

/** Replay the log. Entries that a later entry undid are skipped. */
export function derive(caseFile: CaseFile, entries: Entry[]): Derived {
  const undone = new Set<number>()
  for (const e of entries) if (e.act.kind === 'undo') undone.add(e.act.target)
  const d: Derived = { file: caseFile, claimVersion: 0, decisions: new Map(), acceptedLinks: [], items: [...caseFile.items], grades: new Map(), unverified: new Set(), excluded: new Set(), exclusions: {}, analystConfidence: {}, edits: {}, undone }
  for (const e of entries) {
    if (undone.has(e.id)) continue
    const a = e.act
    const sameClaims = (e.claimVersion ?? 0) === d.claimVersion
    switch (a.kind) {
      case 'grade': {
        const index = d.items.findIndex(i => i.id === a.itemId)
        // A later undo can remove the underlying record. Never apply its grade to a new item.
        if (index < 0 || !validGrade(a)) break
        const item = d.items[index]
        d.items[index] = { ...item, source: { ...item.source, reliability: a.reliability } }
        d.grades.set(a.itemId, { reliability: a.reliability, information: a.information })
        break
      }
      case 'claims':
        d.file = rebuildClaims(d.file, a.claims, a.question)
        if (a.suggestion) d.decisions.set(a.suggestion, true)
        d.claimVersion = e.id
        d.items = d.items.map(item => isFirstHand(item) ? { ...item, review: {} } : item)
        d.analystConfidence = {}
        d.approval = undefined
        break
      case 'model': {
        d.decisions.set(a.key, a.accepted)
        const link = a.accepted && validLink(a.link, d.items)
        if (link) d.acceptedLinks.push(link)
        break
      }
      case 'first-hand':
        d.items = d.items.map(item => item.id === a.itemId
          ? { ...item, firstHand: a.value, review: a.value ? {} : undefined } : item)
        d.approval = undefined
        break
      case 'exclude':
        d.excluded.add(a.itemId)
        d.exclusions[a.itemId] = { at: e.at, initials: e.initials }
        break
      case 'restore':
        d.excluded.delete(a.itemId)
        delete d.exclusions[a.itemId]
        break
      case 'add':
        d.items.push(...a.items.map(item => !sameClaims && isFirstHand(item) ? { ...item, review: {} } : item))
        // A record filed now cannot carry an exclusion made before it existed.
        for (const i of a.items) {
          d.excluded.delete(i.id)
          delete d.exclusions[i.id]
        }
        break
      case 'review': {
        const index = d.items.findIndex(i => i.id === a.itemId)
        const item = d.items[index]
        // The original entry must survive an undo. Its addition may itself have been undone.
        if (sameClaims && item?.review !== undefined && isFirstHand(item)) {
          d.items[index] = { ...item, review: { ...item.review, [a.claimId]: a.decision } }
        }
        break
      }
      case 'confidence':
        if (sameClaims) d.analystConfidence[a.claimId] = a.level
        break
      case 'edit':
        d.edits[a.key] = { text: a.text, base: a.base }
        break
      case 'discard-edit':
        delete d.edits[a.key]
        break
      case 'approve':
        if (sameClaims) d.approval = { at: e.at, initials: e.initials, signature: a.signature }
        break
      case 'undo':
        break
    }
  }
  for (const item of d.items) {
    if (!isFirstHand(item) || item.review === undefined) continue
    const matches = matchClaims(item, d.file.claims)
    // No matching claim means the record cannot have been reviewed for this assessment.
    if (matches.every(m => (item.review?.[m.claimId] ?? 'unverified') === 'unverified')) {
      d.unverified.add(item.id)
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
  review: { required: boolean; missing: string[]; excluded: string[]; unverified: string[] }
  approved: boolean
}

export const citationPattern = /(\bE-\d{3,}\b)/g

/** Test the editor and the saved brief against exactly the same record set. */
export function checkCitations(derived: Derived, paragraphs: { key: string; text: string; template: string }[]) {
  const ids = new Set(derived.items.map(item => item.id))
  const missing = new Set<string>()
  const excluded = new Set<string>()
  const unverified = new Set<string>()
  for (const { key, text, template } of paragraphs) {
    for (const id of text.match(citationPattern) ?? []) {
      if (!ids.has(id)) missing.add(id)
      // A gap can point to material awaiting review. It is marked in the brief and in print.
      if (key !== 'gaps' && derived.unverified.has(id) && !derived.excluded.has(id)) unverified.add(id)
    }
    if (!derived.excluded.size || text === template) continue
    // The template itself explains exclusions. Check only the analyst's additions,
    // including a second citation to an ID already mentioned in that explanation.
    const additions = template.split('\n').reduce((rest, line) => rest.replace(line, ' '), text)
    for (const id of additions.match(citationPattern) ?? []) if (derived.excluded.has(id)) excluded.add(id)
  }
  return { missing: [...missing], excluded: [...excluded], unverified: [...unverified] }
}

export function view(caseFile: CaseFile, entries: Entry[]): View {
  const derived = derive(caseFile, entries)
  const assessment = assess({ caseFile: derived.file, items: derived.items, excluded: derived.excluded,
    analystConfidence: derived.analystConfidence, reviewedLinks: derived.acceptedLinks.map(asReviewedLink) })
  const draft = draftBrief(derived.file, derived.items, assessment)
  const brief = draft.map((p) => {
    const edit = derived.edits[p.key]
    return edit ? { ...p, text: edit.text, edited: true, stale: edit.base !== p.text } : { ...p, edited: false, stale: false }
  })
  // Freeze section boundaries and the basis of each edit at signing time. Replaying
  // an undo must never rewrite what an earlier approval meant.
  const paragraphs = brief.map(p => [p.key, p.text, derived.edits[p.key]?.base])
  // Bind both grades to approval without changing the signatures of older, ungraded briefs.
  const signature = JSON.stringify(derived.grades.size ? [paragraphs, [...derived.grades]] : paragraphs)
  const issues = checkCitations(derived, brief.map((p, i) => ({ key: p.key, text: p.text, template: draft[i].text })))
  const required = brief.some(p => p.stale) || Object.values(issues).some(ids => ids.length > 0)
  const approved = !required && derived.approval?.signature === signature
  return { derived, assessment, draft, brief, signature, review: { ...issues, required }, approved }
}

/** The view before the most recent entry, for strike-and-retype change marks. */
export function previousView(caseFile: CaseFile, entries: Entry[]): View | undefined {
  return entries.length ? view(caseFile, entries.slice(0, -1)) : undefined
}

export function describe(act: Act, entries: Entry[]): string {
  switch (act.kind) {
    case 'grade':
      return `Graded ${act.itemId}. Source reliability ${act.reliability}, information credibility ${act.information}.`
    case 'claims':
      if (act.suggestion) return 'Accepted Gemini claim “' + act.suggestion.slice(6) + '”.'
      return act.claims.length ? 'Updated claims to ' + act.claims.map(c => '“' + c.name + '”').join(', ') + '.' : 'Cleared claims to trace all records.'
    case 'model':
      return (act.accepted ? 'Accepted' : 'Rejected') + ' Gemini suggestion for ' + act.label + '.'
    case 'first-hand':
      return 'Marked ' + act.itemId + (act.value ? ' as first-hand, awaiting review.' : ' as a reported account.')
    case 'exclude':
      return `Excluded ${act.itemId} from assessment.`
    case 'restore':
      return `Restored ${act.itemId} to assessment.`
    case 'add': {
      const ids = act.items.map((i) => i.id)
      return ids.length === 1 ? `Added ${ids[0]}, ${act.label}.` : `Added ${ids[0]} to ${ids[ids.length - 1]}, ${act.label}.`
    }
    case 'review':
      return `Reviewed ${act.itemId} for "${act.claimShort}" and selected "${act.label}".`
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

export { evidenceId } from '../engine/ids'
