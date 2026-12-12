import { describe, expect, it } from 'vitest'
import { echoCase, manualItem } from '../case'
import { assess } from './assess'
import type { Item } from './types'

const now = new Date('2026-12-12T11:45:00Z')
const opening = echoCase.decision.find(rule => rule.claim === 'C2' && rule.requires === 'first-hand')!
const denial = 'Northbridge Registry has authorised no replacement staff portal.'

function file(text: string, review: Item['review'], type: Item['type'] = 'internal', excluded = false) {
  const source = { name: 'Duty desk', reliability: 'B' as const }
  const item = manualItem(echoCase, { text, source, type, review }, echoCase.items, now)
  const result = assess({
    caseFile: echoCase, items: [...echoCase.items, item],
    excluded: new Set(excluded ? [item.id] : []), analystConfidence: {},
  })
  const [portal, replacement] = result.findings
  return { item, result, portal, replacement, gap: replacement.gaps.find(g => g.id === 'authorisation')! }
}

describe('An analyst reviews each matched claim in a typed record', () => {
  it('keeps an explicitly reviewed observation separate from an article it mentions', () => {
    const { item, portal } = file(
      'Wire North reported a breach. Our own audit independently confirmed the portal was compromised.',
      { C1: 'direct' },
    )
    expect(portal.firstHand).toContain(item.id)
    expect(portal.roles[item.id]).toBe('origin')
    expect(portal.tracedOrigins).toBe(2)
    expect(portal.links.some(l => l.from === item.id && l.to === 'E-001')).toBe(true)
  })

  it.each([
    'The staff portal was not compromised.',
    'We cannot confirm whether the staff portal was compromised.',
    'A caller claims the staff portal was compromised. We have not verified that report.',
    'Our review confirmed the staff portal was compromised.',
  ])('holds unreviewed wording outside the decision — %s', text => {
    const { result, item, portal } = file(text, {})
    expect(portal.mentions).not.toContain(item.id)
    expect(portal.against).not.toContain(item.id)
    expect(portal.firstHand).toEqual([])
    expect(result.judgement).toBe(opening.judgement)
    expect(result.nextAction).toBe(opening.nextAction)
  })

  it('preserves the original text and records a denial as counterevidence only', () => {
    const text = '  Review complete.\nThe staff portal was not compromised.\n'
    const { item, portal, result } = file(text, { C1: 'against' })
    expect(item.text).toBe(text)
    expect(portal.against).toContain(item.id)
    expect(portal.mentions).not.toContain(item.id)
    expect(result.judgement).toBe(opening.judgement)
  })

  it('counts a direct observation on one claim without endorsing another', () => {
    const text = 'Our review confirmed a breach. A caller mentioned a replacement staff portal.'
    const { portal, replacement, item, result } = file(text, { C1: 'direct' })
    expect(portal.firstHand).toContain(item.id)
    expect(replacement.mentions).not.toContain(item.id)
    expect(result.judgement).toMatch(/portal may be compromised/)
  })

  it('holds authorisation open until the analyst verifies an explicit denial', () => {
    const text = 'We cannot confirm reports that Northbridge authorised no replacement staff portal.'
    const held = file(text, { C2: 'unverified' }, 'statement')
    expect(held.gap.open).toBe(true)
    expect(held.replacement.firstHand).not.toContain(held.item.id)
    const receipt = file(text, { C2: 'direct' })
    expect(receipt.replacement.firstHand).toContain(receipt.item.id)
    expect(receipt.gap.open).toBe(true)
    expect(receipt.result.judgement).toBe(opening.judgement)
    const verified = file(denial, { C2: 'denial' }, 'statement')
    expect(verified.gap).toMatchObject({ open: false, ids: [verified.item.id] })
    expect(verified.result.judgement).toMatch(/unauthorised replacement messages/)
    expect(file(denial, { C2: 'denial' }, 'statement', true).gap.open).toBe(true)
  })

  it('does not convert an unrelated choice, a third-party item or receipt alone into a denial', () => {
    expect(file(denial, { C1: 'direct' }).gap.open).toBe(true)
    expect(file(denial, { C2: 'denial' }, 'social').gap.open).toBe(true)
    expect(file('A replacement staff portal message arrived.', { C2: 'denial' }).gap.open).toBe(true)
  })

  it('can mark a denial and counterevidence independently in one statement', () => {
    const { portal, replacement, gap, item, result } = file(
      'The staff portal was not compromised. ' + denial, { C1: 'against', C2: 'denial' }, 'statement',
    )
    expect(portal.against).toContain(item.id)
    expect(portal.firstHand).toEqual([])
    expect(replacement.firstHand).toContain(item.id)
    expect(gap.open).toBe(false)
    expect(result.judgement).toMatch(/unauthorised replacement messages/)
  })
})
