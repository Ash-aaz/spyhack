import { describe, expect, it } from 'vitest'
import { echoCase, manualItem, presetItems } from '../case'
import { view, type Act, type Entry } from './log'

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
