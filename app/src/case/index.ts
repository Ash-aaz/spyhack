import type { CaseFile, Item, Preset } from '../engine/types'
import { evidenceId, nextId } from '../state/log'
import raw from './echo-case.json'

export const echoCase = raw as unknown as CaseFile
export const ANALYST_INITIALS = 'AJ'

/** IDs held back for records that arrive later, so the numbering matches the case plan. */
const reserved = (c: CaseFile) => c.presets.flatMap((p) => (p.fixedId ? [p.fixedId] : []))

/** Turn a preset into items with evidence IDs and receipt times. Pass `issued` so an ID from an undone addition is never reused. */
export function presetItems(c: CaseFile, preset: Preset, current: Item[], now: Date, issued: string[] = []): Item[] {
  if (preset.fixedId) return preset.items.slice(0, 1).map((i) => ({ ...i, id: preset.fixedId!, time: now.toISOString(), added: true }))
  const start = nextId(current, [...reserved(c), ...issued])
  return preset.items.map((i, n) => ({ ...i, id: evidenceId(start + n), time: new Date(now.getTime() + n * 1000).toISOString(), added: true }))
}

/** A record typed in by the analyst. */
export function manualItem(c: CaseFile, fields: Pick<Item, 'type' | 'source' | 'text'>, current: Item[], now: Date, issued: string[] = []): Item {
  return { ...fields, id: evidenceId(nextId(current, [...reserved(c), ...issued])), time: now.toISOString(), added: true }
}
