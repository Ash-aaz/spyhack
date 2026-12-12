import { describe, expect, it } from 'vitest'
import { headline, stepFor, stepOpen } from './steps.ts'

describe('stepFor', () => {
  it('shows Add when there is no report, whatever was asked for', () => {
    expect(stepFor({ hasReport: false, hasDecision: false })).toBe('add')
    expect(stepFor({ hasReport: false, hasDecision: false, wanted: 'decide' })).toBe('add')
  })
  it('opens on Read once there is a report', () => {
    expect(stepFor({ hasReport: true, hasDecision: true })).toBe('read')
  })
  it('keeps the step the analyst picked', () => {
    expect(stepFor({ hasReport: true, hasDecision: true, wanted: 'decide' })).toBe('decide')
    expect(stepFor({ hasReport: true, hasDecision: true, wanted: 'add' })).toBe('add')
  })
  it('falls back to Read when there is no decision yet', () => {
    expect(stepFor({ hasReport: true, hasDecision: false, wanted: 'decide' })).toBe('read')
  })
})

describe('stepOpen', () => {
  it('only lets the analyst reach steps that have something to show', () => {
    expect(stepOpen('add', { hasReport: false, hasDecision: false })).toBe(true)
    expect(stepOpen('read', { hasReport: false, hasDecision: false })).toBe(false)
    expect(stepOpen('decide', { hasReport: true, hasDecision: false })).toBe(false)
    expect(stepOpen('decide', { hasReport: true, hasDecision: true })).toBe(true)
  })
})

describe('headline', () => {
  it('puts each outcome in plain words', () => {
    expect(headline('hold')).toBe('Hold this one.')
    expect(headline('repeat')).toMatch(/^Repeat/)
    expect(headline('rebut')).toMatch(/rebuttal/)
  })
})
