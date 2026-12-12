import { isFirstHand, matchClaims, mentionsDenial } from '../engine/assess'
import type { CaseFile, Item, Preset, ReviewDecision } from '../engine/types'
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

/** Keep the form, recorded decision and item sheet in agreement for each matched claim. */
export function reviewFields(c: CaseFile, item: Pick<Item, 'type' | 'text' | 'review'>) {
  if (!isFirstHand(item)) return []
  return matchClaims(item, c.claims).map(({ claimId }) => {
    const claim = c.claims.find(candidate => candidate.id === claimId)!
    const receipt = claim.gaps.some(g => g.id === 'authorisation')
    const options: { value: ReviewDecision; label: string }[] = [
      { value: 'unverified', label: 'Unverified' },
      { value: 'direct', label: receipt ? 'Direct receipt only' : 'Direct support' },
      { value: 'against', label: 'Counterevidence' },
    ]
    if (mentionsDenial(claim, item.text)) options.push({ value: 'denial', label: 'Authorisation denied' })
    const choice = options.find(option => option.value === item.review?.[claimId]) ?? options[0]
    return { claim, options, choice }
  })
}

/** The inbox supplies a review map even if the analyst made no selections. */
export function manualItem(c: CaseFile, fields: Pick<Item, 'type' | 'source' | 'text' | 'review'>, current: Item[], now: Date, issued: string[] = []): Item {
  const item: Item = { ...fields, id: evidenceId(nextId(current, [...reserved(c), ...issued])), time: now.toISOString(), added: true }
  if (fields.review !== undefined) {
    item.review = Object.fromEntries(reviewFields(c, fields).map(({ claim, choice }) => [claim.id, choice.value]))
  }
  return item
}
