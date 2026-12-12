import { describe, expect, it } from 'vitest'
import { echoCase, manualItem, presetItems } from '../case'
import { describe as describeAction, view, type Act, type Entry } from './log'

const now = new Date('2026-12-12T12:00:00Z')

function session() {
  const log: Entry[] = []
  const current = () => view(echoCase, log)
  const act = (action: Act) => {
    log.push({ id: log.length + 1, initials: 'AJ', at: now.toISOString(), act: action })
    return current()
  }
  const save = (key: string, text: string) => {
    const paragraph = current().draft.find(p => p.key === key)!
    return act({ kind: 'edit', key, heading: paragraph.heading, text, base: paragraph.text })
  }
  const approve = () => act({ kind: 'approve', signature: current().signature })
  return { act, save, approve }
}

describe('brief review', () => {
  const typedPortal = () => manualItem(echoCase, {
    type: 'internal', source: { name: 'Review team', reliability: 'B' },
    text: 'The staff portal was not compromised.', review: {},
  }, echoCase.items, now)
  const counter = {
    kind: 'review', claimId: 'C1', claimShort: 'Alleged portal compromise',
    itemId: 'E-026', decision: 'against', label: 'Counterevidence',
  } as const

  it('keeps typed decisions in the log without changing the filed record or reusing a withdrawn record', () => {
    const { act } = session()
    const item = typedPortal()
    act({ kind: 'add', items: [item], label: 'a typed internal report' })
    const checked = act(counter)
    expect(describeAction(counter, [])).toBe('Reviewed E-026 for "Alleged portal compromise" and selected "Counterevidence".')
    expect(checked.derived.items.at(-1)?.review).toEqual({ C1: 'against' })
    expect(item.review).toEqual({ C1: 'unverified' })
    expect(act({ kind: 'undo', target: 2 }).derived.items.at(-1)?.review).toEqual({ C1: 'unverified' })
    act(counter)
    expect(act({ kind: 'undo', target: 1 }).derived.items.some(i => i.id === item.id)).toBe(false)
  })

  it('cannot apply later review decisions to records from the original case', () => {
    const { act } = session()
    const state = act({ ...counter, itemId: 'E-023' })
    expect(state.derived.items).toEqual(echoCase.items)
    expect(state.derived.items.find(i => i.id === 'E-023')?.review).toBeUndefined()
  })

  it('holds an analyst judgement citing unverified evidence until the record is reviewed', () => {
    const { act, save, approve } = session()
    act({ kind: 'add', items: [typedPortal()], label: 'a typed internal report' })
    const before = save('judgement', 'Confirmed by E-026 and E-026.')
    expect(before.review.unverified).toEqual(['E-026'])
    expect(approve().approved).toBe(false)
    const after = act(counter)
    expect(after.review.unverified).toEqual([])
    save('judgement', 'E-026 disputes the claim.')
    expect(approve().approved).toBe(true)
    const back = act({ kind: 'undo', target: 4 })
    expect(back.approved).toBe(false)
    expect(back.review.unverified).toEqual(['E-026'])
  })

  it('allows unverified material to be identified as a gap, without treating it as evidence', () => {
    const { act, save, approve } = session()
    act({ kind: 'add', items: [typedPortal()], label: 'a typed internal report' })
    save('gaps', 'Check whether E-026 is reliable.')
    expect(approve().approved).toBe(true)
    expect(save('for', 'Consider E-026.').review.required).toBe(true)
  })

  it('cannot move evidence between paragraphs and reuse the old approval', () => {
    const { save, approve } = session()
    save('for', 'Source E-001.\n\nStaff report E-023.')
    save('against', 'Review E-024.')
    const signed = approve()
    expect(signed.approved).toBe(true)
    save('for', 'Source E-001.')
    const moved = save('against', 'Staff report E-023.\n\nReview E-024.')
    expect(moved.approved).toBe(false)
    expect(moved.signature).not.toBe(signed.signature)
  })

  it('keeps the approved basis fixed when the analyst undoes earlier review events', () => {
    const { act, save, approve } = session()
    const words = 'Only the duty analyst has reviewed these sources.'
    save('confidence', words)
    act({ kind: 'confidence', claimId: 'C1', claimShort: 'Portal', level: 'high' })
    save('confidence', words)
    const signed = approve()
    expect(signed.approved).toBe(true)
    act({ kind: 'undo', target: 3 })
    const restored = act({ kind: 'undo', target: 2 })
    expect(restored.assessment.findings[0].confidence.level).toBe('low')
    expect(restored.approved).toBe(false)
  })

  it('suspends approval while a cited copy is excluded even when the six paragraphs are identical', () => {
    const { save, approve, act } = session()
    save('action', 'Check the City Ledger coverage (E-002).')
    const signed = approve()
    expect(signed.approved).toBe(true)
    const excluded = act({ kind: 'exclude', itemId: 'E-002' })
    expect(excluded.signature).toBe(signed.signature)
    expect(excluded.review.excluded).toEqual(['E-002'])
    expect(excluded.review.required).toBe(true)
    expect(excluded.approved).toBe(false)
    const restored = act({ kind: 'restore', itemId: 'E-002' })
    expect(restored.review.required).toBe(false)
    expect(restored.approved).toBe(true)
  })

  it('allows a template explanation of an exclusion, but catches a new citation to the same record', () => {
    const { act, approve, save } = session()
    const excluded = act({ kind: 'exclude', itemId: 'E-001' })
    const explanation = excluded.draft.find(p => p.key === 'for')!.text
    expect(explanation).toContain('E-001 is excluded')
    expect(approve().approved).toBe(true)
    expect(save('for', explanation + '\nRequest a review.').review.required).toBe(false)
    expect(save('for', explanation + '\nProceed on E-001.').review.excluded).toEqual(['E-001'])
  })

  it('withdraws approval if an analyst undoes the addition of a cited record outside both findings', () => {
    const { act, save, approve } = session()
    const item = manualItem(echoCase, {
      type: 'internal', source: { name: 'Duty rota', reliability: 'B' }, text: 'The next briefing begins at 14:00.',
    }, echoCase.items, now)
    expect(item.id).toBe('E-026')
    act({ kind: 'add', items: [item], label: 'rota' })
    save('action', 'Attend the briefing (E-026).')
    const signed = approve()
    const undone = act({ kind: 'undo', target: 1 })
    expect(undone.signature).toBe(signed.signature)
    expect(undone.review.missing).toEqual(['E-026'])
    expect(undone.review.required).toBe(true)
    expect(undone.approved).toBe(false)
    expect(act({ kind: 'discard-edit', key: 'action', heading: 'Next action' }).review.required).toBe(false)
  })

  it('requires fresh approval after confirming the same wording against a changed confidence suggestion', () => {
    const { act, save, approve } = session()
    const words = 'Review the source grades before handover.'
    save('confidence', words)
    const signed = approve()
    const changed = act({ kind: 'confidence', claimId: 'C1', claimShort: 'Portal', level: 'high' })
    expect(changed.signature).toBe(signed.signature)
    expect(changed.review.required).toBe(true)
    expect(changed.approved).toBe(false)
    const confirmed = save('confidence', words)
    expect(confirmed.review.required).toBe(false)
    expect(confirmed.approved).toBe(false)
    expect(approve().approved).toBe(true)
  })

  it('retains an approved analyst edit and its valid citation through ten extra copies', () => {
    const { act, save, approve } = session()
    save('action', 'Check the service desk record (E-023).')
    const signed = approve()
    const preset = echoCase.presets.find(p => p.id === 'copies')!
    const items = presetItems(echoCase, preset, echoCase.items, now)
    const after = act({ kind: 'add', items, label: preset.logLabel })
    expect(after.signature).toBe(signed.signature)
    expect(after.review.required).toBe(false)
    expect(after.approved).toBe(true)
  })
})
