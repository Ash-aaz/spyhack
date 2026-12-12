import { describe, expect, it } from 'vitest'
import { echoCase, presetItems, manualItem } from '../case'
import key from '../case/answer-key.json'
import { assess } from './assess'
import { extractReferences } from './references'
import { dtg } from './dtg'
import { view, previousView, issuedIds, type Entry, type Act } from '../state/log'
import type { Item } from './types'

const run = (items: Item[] = echoCase.items, excluded: string[] = []) =>
  assess({ caseFile: echoCase, items, excluded: new Set(excluded), analystConfidence: {} })
const finding = (a: ReturnType<typeof run>, id: string) => a.findings.find((f) => f.claimId === id)!
const preset = (id: string) => echoCase.presets.find((p) => p.id === id)!
const now = new Date('2026-12-12T10:34:00Z')
const sorted = (xs: string[]) => [...xs].sort()

describe('reference extraction against the answer key', () => {
  const links = extractReferences(echoCase.items)
  it('finds exactly the expected direct references', () => {
    const found: Record<string, string[]> = {}
    for (const l of links) found[l.from] = sorted([...(found[l.from] ?? []), l.to])
    expect(found).toEqual(key.directReferences)
  })
  it('gives every link a reason and a quote from the item', () => {
    for (const l of links) {
      expect(l.reason.length).toBeGreaterThan(10)
      const from = echoCase.items.find((i) => i.id === l.from)!
      expect(from.text).toContain(l.quote)
      for (const m of l.matches) expect(from.text).toContain(m)
    }
  })
  it('marks the E-001 and E-003 references as circular', () => {
    expect(links.find((l) => l.id === 'E-001>E-003')?.circular).toBe(true)
    expect(links.find((l) => l.id === 'E-003>E-001')?.circular).toBe(true)
    expect(links.find((l) => l.id === 'E-002>E-001')?.circular).toBe(true) // E-003 also names City Ledger
    expect(links.find((l) => l.id === 'E-005>E-001')?.circular).toBeFalsy()
  })
})

describe('opening assessment against the answer key', () => {
  const a = run()
  for (const id of ['C1', 'C2'] as const) {
    it(`${id} matches`, () => {
      const f = finding(a, id)
      const k = key[id]
      expect(f.mentions).toEqual(k.mentions)
      expect(f.origins.map((o) => o.id)).toEqual(k.origins)
      expect(sorted(f.origins.flatMap((o) => o.copies))).toEqual(k.copies)
      expect(f.unresolved.map((l) => [l.from, l.to])).toEqual(k.unresolved)
      expect(f.against).toEqual(k.against)
      expect(f.confidence.level).toBe(k.confidence)
    })
  }
  it('counts 22 mentions, 1 traced origin, 1 unresolved link for the allegation', () => {
    const f = finding(a, 'C1')
    expect([f.mentions.length, f.tracedOrigins, f.unresolvedLinks]).toEqual([22, 1, 1])
  })
  it('cautions staff and leaves the breach unverified', () => {
    expect(a.judgement).toBe('Caution staff while we check the replacement messages.')
  })
})

describe('plan test 1: many reports trace to one claim source', () => {
  it('adding ten copies raises mentions and nothing else', () => {
    const before = run()
    const items = [...echoCase.items, ...presetItems(echoCase, preset('copies'), echoCase.items, now)]
    const after = run(items)
    const [b, f] = [finding(before, 'C1'), finding(after, 'C1')]
    expect(items.length).toBe(34)
    expect(f.mentions.length).toBe(32)
    expect(f.tracedOrigins).toBe(1)
    expect(f.unresolvedLinks).toBe(1)
    expect(f.confidence).toEqual(b.confidence)
    expect(f.confidence.level).toBe('low')
    expect(f.gaps).toEqual(b.gaps)
    expect(after.judgement).toBe(before.judgement)
    expect(after.nextAction).toBe(before.nextAction)
    expect(finding(after, 'C2')).toEqual(finding(before, 'C2'))
  })
  it('numbers the copies E-026 to E-035 and keeps E-025 for the statement', () => {
    const copies = presetItems(echoCase, preset('copies'), echoCase.items, now)
    expect(copies[0].id).toBe('E-026')
    expect(copies[9].id).toBe('E-035')
    expect(presetItems(echoCase, preset('statement'), echoCase.items, now)[0].id).toBe('E-025')
  })
})

describe('plan test 2: three genuinely independent reports', () => {
  it('keeps three first-hand records separate even when their wording is similar', () => {
    const text = 'Audit log extract. We observed unauthorised access to the staff portal administration account before the morning shift.'
    let items = [...echoCase.items]
    for (const name of ['Network team', 'Identity team', 'Hosting provider']) {
      items = [...items, manualItem(echoCase, { type: 'internal', source: { name, reliability: 'B' }, text }, items, now)]
    }
    const f = finding(run(items), 'C1')
    expect(f.tracedOrigins).toBe(4)
    expect(f.origins.filter((o) => o.firstHand).length).toBe(3)
    expect(f.origins.filter((o) => o.firstHand).every((o) => o.copies.length === 0)).toBe(true)
    // Similar wording is reported as possible links, never merged.
    expect(f.unresolvedLinks).toBeGreaterThanOrEqual(3)
  })
})

describe('plan test 3: a legitimate statement is widely shared', () => {
  it('repetition of the statement adds mentions, not origins, and no verdict', () => {
    const statement = presetItems(echoCase, preset('statement'), echoCase.items, now)
    let items = [...echoCase.items, ...statement]
    const before = finding(run(items), 'C2')
    for (let n = 0; n < 10; n++) {
      items = [
        ...items,
        manualItem(
          echoCase,
          { type: 'social', source: { name: `@sharer_${n}`, reliability: 'F' }, text: 'Northbridge Registry has authorised no replacement staff portal. The messages announcing a replacement do not represent our instructions.' },
          items,
          now,
        ),
      ]
    }
    const a = run(items)
    const after = finding(a, 'C2')
    expect(after.mentions.length).toBe(before.mentions.length + 10)
    expect(after.tracedOrigins).toBe(before.tracedOrigins)
    expect(after.confidence.level).toBe(before.confidence.level)
    expect(JSON.stringify(a)).not.toMatch(/malicious|coordinated/i)
  })
})

describe('plan test 4: exclude and restore one source', () => {
  it('changes only the dependent finding and restores exactly', () => {
    const before = run()
    const during = run(echoCase.items, ['E-001'])
    const f = finding(during, 'C1')
    expect(f.mentions.length).toBe(21)
    expect(f.tracedOrigins).toBe(0)
    expect(f.dependOnExcluded.length).toBe(20)
    expect(f.excluded).toEqual(['E-001'])
    expect(finding(during, 'C2')).toEqual(finding(before, 'C2'))
    expect(run(echoCase.items, [])).toEqual(before)
  })
  it('excluding a copy in the middle of a chain removes one mention only', () => {
    const f = finding(run(echoCase.items, ['E-004']), 'C1')
    expect([f.mentions.length, f.tracedOrigins, f.dependOnExcluded.length]).toEqual([21, 1, 0])
  })
})

describe('the independent record', () => {
  it('the Registry statement changes the replacement finding and the action, not the allegation', () => {
    const before = run()
    const after = run([...echoCase.items, ...presetItems(echoCase, preset('statement'), echoCase.items, now)])
    expect(finding(after, 'C1')).toEqual(finding(before, 'C1'))
    const f = finding(after, 'C2')
    expect([f.mentions.length, f.tracedOrigins, f.unresolvedLinks]).toEqual([2, 2, 0])
    expect(f.confidence.level).toBe('high')
    expect(f.gaps).toEqual([{ id: 'authorisation', text: 'Unauthorised replacement.', ids: ['E-025'], open: false }])
    expect(after.judgement).toBe('Warn staff about the unauthorised replacement messages.')
  })
  it('one first-hand record of a compromise changes the allegation where ten copies did not', () => {
    const record = manualItem(
      echoCase,
      { type: 'internal', source: { name: 'Infrastructure team', reliability: 'B' }, text: 'Administration console audit log shows unauthorised access to the staff portal at 0412Z.' },
      echoCase.items,
      now,
    )
    const a = run([...echoCase.items, record])
    const f = finding(a, 'C1')
    expect(f.tracedOrigins).toBe(2)
    expect(f.confidence.level).toBe('moderate')
    expect(a.judgement).toMatch(/portal may be compromised/)
  })
})

describe('analyst log', () => {
  let n = 0
  const entry = (act: Act): Entry => ({ id: ++n, at: now.toISOString(), initials: 'AJ', act })
  it('undo restores the earlier view and keeps the log', () => {
    const opening = view(echoCase, [])
    const e1 = entry({ kind: 'exclude', itemId: 'E-001' })
    const excluded = view(echoCase, [e1])
    expect(excluded.assessment.findings[0].tracedOrigins).toBe(0)
    expect(previousView(echoCase, [e1])!.assessment).toEqual(opening.assessment)
    const e2 = entry({ kind: 'undo', target: e1.id })
    const undone = view(echoCase, [e1, e2])
    expect(undone.assessment).toEqual(opening.assessment)
    expect(undone.derived.undone.has(e1.id)).toBe(true)
  })
  it('a change to the findings after approval withdraws the approval', () => {
    const opening = view(echoCase, [])
    const approve = entry({ kind: 'approve', signature: opening.signature })
    expect(view(echoCase, [approve]).approved).toBe(true)
    const add = entry({ kind: 'add', items: presetItems(echoCase, preset('statement'), echoCase.items, now), label: 'x' })
    expect(view(echoCase, [approve, add]).approved).toBe(false)
  })
  it('every judgement in the brief cites evidence that exists', () => {
    const v = view(echoCase, [])
    const ids = new Set(v.derived.items.map((i) => i.id))
    const cited = v.signature.match(/E-\d{3}/g) ?? []
    expect(cited.length).toBeGreaterThan(5)
    for (const id of cited) expect(ids.has(id)).toBe(true)
  })
})

describe('COD-B checks from issue #3', () => {
  let n = 100
  const entry = (act: Act): Entry => ({ id: ++n, at: now.toISOString(), initials: 'AJ', act })
  const para = (v: ReturnType<typeof view>, k: string) => v.brief.find((p) => p.key === k)!.text
  const statement = () => entry({ kind: 'add', items: presetItems(echoCase, preset('statement'), echoCase.items, now), label: 'x' })

  it('analyst confidence does not change what the record establishes', () => {
    const opening = view(echoCase, [])
    const c1 = view(echoCase, [entry({ kind: 'confidence', claimId: 'C1', claimShort: 'x', level: 'moderate' })])
    expect(para(c1, 'judgement')).toBe(para(opening, 'judgement'))
    expect(para(c1, 'action')).toBe(para(opening, 'action'))
    expect(para(c1, 'confidence')).toMatch(/moderate \(set by the analyst\)/)
    const c2 = view(echoCase, [entry({ kind: 'confidence', claimId: 'C2', claimShort: 'x', level: 'high' })])
    expect(c2.assessment.judgement).toBe('Caution staff while we check the replacement messages.')
  })
  it('a second receipt record without authorisation evidence does not trigger the warning', () => {
    const second = manualItem(echoCase, { type: 'internal', source: { name: 'Mail team', reliability: 'B' }, text: 'Mail gateway log shows inbound messages announcing a replacement portal.' }, echoCase.items, now)
    const a = run([...echoCase.items, second])
    expect(a.judgement).toBe('Caution staff while we check the replacement messages.')
    const f = finding(a, 'C2')
    expect(f.firstHand.length).toBe(2)
    expect(f.confidence.level).toBe('moderate')
    expect(f.gaps.find((g) => g.id === 'authorisation')?.open).toBe(true)
  })
  it('the denial alone supports the warning when the receipt record is excluded', () => {
    const v = view(echoCase, [statement(), entry({ kind: 'exclude', itemId: 'E-023' })])
    expect(v.assessment.judgement).toBe('Warn staff about the unauthorised replacement messages.')
    expect(para(v, 'action')).not.toMatch(/whether a replacement was authorised/)
    expect(para(v, 'judgement')).toMatch(/E-025/)
    expect(para(v, 'judgement')).not.toMatch(/E-023/)
  })
  it('ten copies after approval leave the brief text and the approval intact', () => {
    const opening = view(echoCase, [])
    const approve = entry({ kind: 'approve', signature: opening.signature })
    const copies = entry({ kind: 'add', items: presetItems(echoCase, preset('copies'), echoCase.items, now), label: 'x' })
    const after = view(echoCase, [approve, copies])
    expect(after.signature).toBe(opening.signature)
    expect(after.approved).toBe(true)
    expect(after.assessment.findings[0].mentions.length).toBe(32)
  })
  it('the brief does not describe the unresolved email as traced', () => {
    const v = view(echoCase, [])
    expect(v.signature).not.toMatch(/22 mentions trace/)
    expect(para(v, 'for')).toMatch(/E-022 gives no reference/)
  })
})

describe('COD-B controls from issue #1 and #3', () => {
  let n = 200
  const entry = (act: Act): Entry => ({ id: ++n, at: now.toISOString(), initials: 'AJ', act })
  const hearsay = (items: Item[]) =>
    manualItem(echoCase, { type: 'social', source: { name: '@passer_by', reliability: 'F' }, text: 'I heard that Northbridge Registry has authorised no replacement staff portal.' }, items, now)

  it('a social post repeating the denial does not close the authorisation gap', () => {
    const a = run([...echoCase.items, hearsay(echoCase.items)])
    expect(finding(a, 'C2').gaps.find((g) => g.id === 'authorisation')?.open).toBe(true)
    expect(a.judgement).toBe('Caution staff while we check the replacement messages.')
  })
  it('the gap reopens when the statement is undone, even with the post still on file', () => {
    const post = entry({ kind: 'add', items: [hearsay(echoCase.items)], label: 'x' })
    const statement = entry({ kind: 'add', items: presetItems(echoCase, preset('statement'), echoCase.items, now), label: 'x' })
    expect(view(echoCase, [post, statement]).assessment.judgement).toBe('Warn staff about the unauthorised replacement messages.')
    const undone = view(echoCase, [post, statement, entry({ kind: 'undo', target: statement.id })])
    expect(undone.assessment.judgement).toBe('Caution staff while we check the replacement messages.')
  })
  it('an evidence ID from an undone addition is never reused and never inherits an exclusion', () => {
    const batch = entry({ kind: 'add', items: presetItems(echoCase, preset('copies'), echoCase.items, now), label: 'x' })
    const exclude = entry({ kind: 'exclude', itemId: 'E-026' })
    const undo = entry({ kind: 'undo', target: batch.id })
    const log = [batch, exclude, undo]
    const before = view(echoCase, log)
    const report = manualItem(echoCase, { type: 'internal', source: { name: 'Infrastructure team', reliability: 'B' }, text: 'Audit log shows unauthorised access to the staff portal.' }, before.derived.items, now, issuedIds(log))
    expect(report.id).toBe('E-036')
    const after = view(echoCase, [...log, entry({ kind: 'add', items: [report], label: 'x' })])
    expect(after.derived.excluded.has(report.id)).toBe(false)
    expect(after.assessment.findings[0].tracedOrigins).toBe(2)
    // Even a record that does reuse an ID starts with a clean sheet.
    const reused = { ...report, id: 'E-026' }
    expect(view(echoCase, [...log, entry({ kind: 'add', items: [reused], label: 'x' })]).derived.excluded.has('E-026')).toBe(false)
  })
})

describe('date-time groups', () => {
  it('formats as DDHHMMZ MON YY', () => {
    expect(dtg('2026-12-12T11:30:00Z')).toBe('121130Z DEC 26')
  })
})
