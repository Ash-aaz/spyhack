import type { Level, Mark, Report } from '../engine/types.ts'
import type { VerifyResult } from '../lib/model.ts'
import type { Verification } from '../engine/decision.ts'
import { CLS_WORDS } from '../engine/types.ts'
import { analyseStory, remarkKey, type Remark, type Story } from '../engine/analyse.ts'

/** One analyst action. The log is append-only: undoing adds a line, it never removes one. Pattern from app/src/state/log.ts. */
export type Act =
  | { kind: 'file'; reports: Report[]; label: string }
  | { kind: 'remark'; reportId: string; sentence: number; mark: Mark | 'machine'; speaker?: string; was: string }
  | { kind: 'exclude'; reportId: string }
  | { kind: 'restore'; reportId: string }
  | { kind: 'confidence'; level: Level; reportId?: string }
  | { kind: 'verify'; reportId: string; claim: string; model: string; result: VerifyResult }
  | { kind: 'undo'; target: number }

export interface Entry {
  id: number
  /** ISO 8601, UTC. */
  at: string
  initials: string
  act: Act
}

export interface Derived {
  reports: Report[]
  excluded: Set<string>
  exclusions: Record<string, { at: string; initials: string }>
  remarks: Record<string, Remark>
  /** Analyst confidence per report. Set only by entries that name a report. */
  confidence: Record<string, { level: Level; at: string; initials: string }>
  /** The latest web check per report. */
  verifications: Record<string, Verification>
  undone: Set<number>
}

/** Replay the log. Entries that a later entry undid are skipped. */
export function derive(entries: Entry[]): Derived {
  const undone = new Set<number>()
  for (const e of entries) if (e.act.kind === 'undo') undone.add(e.act.target)
  const d: Derived = { reports: [], excluded: new Set(), exclusions: {}, remarks: {}, confidence: {}, verifications: {}, undone }
  for (const e of entries) {
    if (undone.has(e.id)) continue
    const a = e.act
    switch (a.kind) {
      case 'file':
        d.reports.push(...a.reports)
        break
      case 'remark': {
        const key = remarkKey(a.reportId, a.sentence)
        if (a.mark === 'machine') delete d.remarks[key]
        else d.remarks[key] = { mark: a.mark, speaker: a.speaker, at: e.at, initials: e.initials }
        break
      }
      case 'exclude':
        d.excluded.add(a.reportId)
        d.exclusions[a.reportId] = { at: e.at, initials: e.initials }
        break
      case 'restore':
        d.excluded.delete(a.reportId)
        delete d.exclusions[a.reportId]
        break
      case 'confidence':
        // An entry from before confidence was kept per report names no report, so it applies to none.
        if (a.reportId) d.confidence[a.reportId] = { level: a.level, at: e.at, initials: e.initials }
        break
      case 'verify':
        d.verifications[a.reportId] = { reportId: a.reportId, claim: a.claim, model: a.model, result: a.result, at: e.at, initials: e.initials }
        break
      case 'undo':
        break
    }
  }
  return d
}

export interface View {
  derived: Derived
  story: Story
}

export function view(entries: Entry[]): View {
  const derived = derive(entries)
  return { derived, story: analyseStory(derived.reports, derived.excluded, derived.remarks) }
}

/** The view before the most recent entry, for strike-and-retype change marks. */
export function previousView(entries: Entry[]): View | undefined {
  return entries.length ? view(entries.slice(0, -1)) : undefined
}

export function describe(act: Act, entries: Entry[]): string {
  switch (act.kind) {
    case 'file': {
      const ids = act.reports.map((r) => r.id)
      if (!ids.length) return `Filed nothing, ${act.label}.`
      return ids.length === 1 ? `Filed ${ids[0]}, ${act.label}.` : `Filed ${ids[0]} to ${ids[ids.length - 1]}, ${act.label}.`
    }
    case 'remark':
      return act.mark === 'machine'
        ? `Returned ${act.reportId}.${act.sentence + 1} to the machine reading.`
        : `Re-marked ${act.reportId}.${act.sentence + 1} as ${CLS_WORDS[act.mark]}${act.speaker ? ` (${act.speaker})` : ''}, was ${act.was}.`
    case 'exclude':
      return `Excluded ${act.reportId} from the check.`
    case 'restore':
      return `Restored ${act.reportId} to the check.`
    case 'confidence':
      return act.reportId ? `Set confidence in ${act.reportId} to ${act.level}.` : `Set confidence to ${act.level}, which applies to no report since the entry predates per-report confidence.`
    case 'verify':
      return `Checked the named sources in ${act.reportId} on the web with the model.`
    case 'undo': {
      const target = entries.find((e) => e.id === act.target)
      return target ? `Undid: ${describe(target.act, entries)}` : 'Undid an earlier action.'
    }
  }
}

export const reportId = (n: number) => `R-${String(n).padStart(3, '0')}`

/** The next free report number. Counts every report ever filed, including undone filings, so IDs are never reused. */
export function nextReportNumber(entries: Entry[]): number {
  const nums = entries.flatMap((e) => (e.act.kind === 'file' ? e.act.reports.map((r) => Number(r.id.replace(/\D/g, ''))) : []))
  return Math.max(0, ...nums.filter((n) => !Number.isNaN(n))) + 1
}
