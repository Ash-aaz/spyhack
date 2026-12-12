import { describe, expect, it } from 'vitest'
import { splitSentences } from './sentences.ts'
import { readText, analyseStory, focusStory } from './analyse.ts'
import { fictionalIds, fictionNotice } from '../lib/fiction.ts'
import { builtDesks } from '../lib/desks.ts'
import type { Report } from './types.ts'
import { EXAMPLES } from '../examples.ts'
import { derive, view, type Entry } from '../state/log.ts'

const cls = (s: string) => {
  const r = readText(s).readings[0]
  return r.cls
}
const rep = (id: string, text: string, source = '[source not given]', url = ''): Report => ({ id, text, source, url })

describe('sentence splitter', () => {
  it('keeps abbreviations, initials, decimals and a.m. inside a sentence', () => {
    const s = splitSentences('Mr. Smith met Dr. Jones in the U.S. Capitol at 9 a.m. on Tuesday with 3.5 tonnes. Then he left.')
    expect(s.map((x) => x.text)).toEqual(['Mr. Smith met Dr. Jones in the U.S. Capitol at 9 a.m. on Tuesday with 3.5 tonnes.', 'Then he left.'])
  })
  it('splits after a closing quote but not before a lower-case speaker tag', () => {
    expect(splitSentences('"We will go." She left.').length).toBe(2)
    expect(splitSentences('"Is it true?" he asked. Yes.').length).toBe(2)
  })
  it('treats headlines and lines without a full stop as sentences', () => {
    expect(splitSentences('PLANT TO CLOSE\nThe plant will close in March, officials said.').length).toBe(2)
  })
  it('joins soft-wrapped lines', () => {
    expect(splitSentences('The minister said that\nthe plant would close.').length).toBe(1)
  })
  it('offsets point back into the text', () => {
    const t = '  One two three four five.\n\n\nSix seven eight nine ten.  '
    for (const s of splitSentences(t)) expect(t.slice(s.start, s.end)).toBe(s.text)
  })
})

describe('attribution', () => {
  it.each([
    'Dana Reeve said the plant would close in March.',
    'The plant will close in March, said Dana Reeve, the chief executive.',
    'In a statement, the Ministry of Health confirmed the plant would close.',
    'According to minutes published by the Northbridge Institute, the board voted to close the plant.',
    "The Ministry of Health's spokesperson confirmed the plant would close.",
    'A spokesperson for the Ministry of Health said the plant would close.',
  ])('first-hand named: %s', (s) => expect(cls(s)).toBe('first'))

  it.each([
    'According to the Pennine Dispatch, the plant will close in March.',
    'The Pennine Dispatch reported that the plant will close in March.',
    'The plant will close in March, citing the Evening Wire report.',
    'The plant will close in March, as reported by the Morning Ledger.',
    'RT @northwatch the plant is closing in March and nobody knows why.',
  ])('second-hand named: %s', (s) => expect(cls(s)).toBe('second'))

  it.each([
    'The plant will close in March, sources say.',
    'A person familiar with the plans said the plant would close.',
    'Officials who asked not to be named said the plant would close.',
    'It is understood that the plant will close in March.',
    'The plant is reportedly losing a great deal of money.',
    'Experts say the town will suffer greatly from the closure.',
    'Many people are saying the closure is a cover-up.',
    'Unconfirmed reports suggest the plant will close by Friday.',
    'Sources told the Pennine Dispatch that Dana Reeve said the plant would close.',
    'A senior official at the Ministry said the report was buried.',
  ])('anonymous: %s', (s) => expect(cls(s)).toBe('anon'))

  it.each(['The plant will close in March and hundreds will lose work.', 'The town has a population of about forty thousand people.'])('none: %s', (s) => expect(cls(s)).toBe('none'))

  it('quotes the matched words', () => {
    const r = readText('The plant will close in March, sources say.').readings[0]
    expect(r.hit?.match).toBe('sources say')
  })

  it('carries a named speaker to a continuing quote and a pronoun', () => {
    const r = readText('Dana Reeve, the chief executive, said the plant would close. "We have no choice," she added. "The costs are too high."').readings
    expect(r.map((x) => x.cls)).toEqual(['first', 'first', 'first'])
    expect(r[1].inherited && r[2].inherited).toBe(true)
  })
  it('a pronoun with no named speaker before it is anonymous', () => {
    expect(cls('They said the plant would close in March.')).toBe('anon')
  })
  it('questions and short lines are not claims', () => {
    const r = readText('Is the plant closing in March? Plant closes.').readings
    expect(r.every((x) => !x.claim)).toBe(true)
  })
})

describe('standing', () => {
  const s = (texts: string[]) => analyseStory(texts.map((t, i) => rep(`R-00${i + 1}`, t)), new Set(), {}).standing
  it('levels', () => {
    expect(s(['Dana Reeve said the plant would close. The Ministry of Health confirmed the plant would close.'])).toBe('Corroborated in the text')
    expect(s(['Dana Reeve said the plant would close in March.'])).toBe('Single named source')
    expect(s(['According to the Pennine Dispatch, the plant will close in March.'])).toBe('Relayed only')
    expect(s(['The plant will close in March, sources say.'])).toBe('Anonymous only')
    expect(s(['The plant will close in March and hundreds will lose work.'])).toBe('Unsourced')
  })
  it('two people from one organisation count as one voice', () => {
    expect(s(['Dana Reeve, a spokesperson for the Northbridge Institute, said the plant would close. Tom Hale of the Northbridge Institute said the plant would close.'])).toBe('Single named source')
  })
  it('examples read as designed', () => {
    const story = (k: string) => analyseStory(EXAMPLES.find((e) => e.key === k)!.reports.map((r, i) => ({ ...r, id: `R-00${i + 1}` })), new Set(), {})
    expect(story('sourced').standing).toBe('Corroborated in the text')
    expect(story('anonymous').standing).toBe('Anonymous only')
    const circle = story('circle')
    expect(circle.standing).toBe('Relayed only')
    expect(circle.trace.counts).toMatchObject({ reports: 5, tracedOrigins: 1 })
  })
})

describe('independence', () => {
  it('circular citation counts once', () => {
    const t = analyseStory([rep('R-001', 'As reported by the Evening Wire, the plant will close.', 'Morning Ledger'), rep('R-002', 'According to the Morning Ledger, the plant will close.', 'Evening Wire')], new Set(), {}).trace
    expect(t.counts.tracedOrigins).toBe(1)
    expect(t.origins[0].circular).toBe(true)
  })
  it('similar wording never merges two reports', () => {
    const w = 'the plant on the river will close in march with the loss of four hundred jobs'
    const t = analyseStory([rep('R-001', `Dana Reeve said ${w}.`), rep('R-002', `Tom Hale said ${w}.`)], new Set(), {}).trace
    expect(t.counts.unresolvedLinks).toBe(1)
    expect(t.counts.tracedOrigins).toBe(2)
  })
  it('an address of one report in another is an explicit link', () => {
    const t = analyseStory([rep('R-001', 'Dana Reeve said the plant would close.', 'Ledger', 'https://ledger.example/a'), rep('R-002', 'See ledger.example/a for the full plant story today.')], new Set(), {}).trace
    expect(t.links.some((l) => l.kind === 'explicit' && l.from === 'R-002' && l.to === 'R-001')).toBe(true)
  })
})

describe('cautions', () => {
  const kinds = (t: string, source = '[source not given]') => analyseStory([rep('R-001', t, source)], new Set(), {}).cautions.map((c) => c.kind)
  it('hedging, urgency, self-confirmation', () => {
    expect(kinds('The plant may close in March, sources say.')).toContain('hedging')
    expect(kinds('BREAKING: share this before it is deleted!!')).toContain('urgency')
    expect(kinds('As we reported last week, the plant will close in March.')).toContain('self')
  })
})

describe('odd input', () => {
  it.each([
    ['empty', ''],
    ['one word', 'Hello'],
    ['no punctuation', 'word '.repeat(3000)],
    ['capitals', 'THE PLANT WILL CLOSE, DANA REEVE SAID. OFFICIALS SAID IT IS UNSAFE!!!'],
    ['non-English', 'Завод закроется в марте, сообщили источники. 工厂将在三月关闭。'],
    ['html', '<script>alert(1)</script><b>The plant will close in March, sources say.</b>'],
    ['emoji', 'The plant 🏭 will close in March 😱 sources say 🔥🔥'],
    ['newlines', '\n\n\n\nThe plant will close.\n\n\n\n\n'],
  ])('%s does not throw', (_n, t) => {
    expect(() => analyseStory([rep('R-001', t)], new Set(), {})).not.toThrow()
  })
  it('50,000 characters reads in well under two seconds', () => {
    const para = 'Dana Reeve said the plant would close in March. Sources say the costs are too high. '
    const t = para.repeat(Math.ceil(50000 / para.length)).slice(0, 50000)
    const t0 = performance.now()
    analyseStory([rep('R-001', t), rep('R-002', t.replace(/Reeve/g, 'Hale'))], new Set(), {})
    expect(performance.now() - t0).toBeLessThan(2000)
  })
})

describe('analyst log', () => {
  const file: Entry = { id: 1, at: '2026-12-12T11:00:00Z', initials: 'AJ', act: { kind: 'file', reports: [rep('R-001', 'The plant will close in March, sources say.')], label: 'test' } }
  it('re-marking changes the standing and undo restores it exactly', () => {
    const remark: Entry = { id: 2, at: '2026-12-12T11:01:00Z', initials: 'AJ', act: { kind: 'remark', reportId: 'R-001', sentence: 0, mark: 'first', speaker: 'Dana Reeve', was: 'anonymous' } }
    const undo: Entry = { id: 3, at: '2026-12-12T11:02:00Z', initials: 'AJ', act: { kind: 'undo', target: 2 } }
    expect(view([file]).story.standing).toBe('Anonymous only')
    expect(view([file, remark]).story.standing).toBe('Single named source')
    const after = view([file, remark, undo])
    expect(after.story.standing).toBe('Anonymous only')
    expect(after.derived.remarks).toEqual(derive([file]).remarks)
    expect(after.story.counts).toEqual(view([file]).story.counts)
  })
  it('exclude and restore', () => {
    const ex: Entry = { id: 2, at: '2026-12-12T11:01:00Z', initials: 'AJ', act: { kind: 'exclude', reportId: 'R-001' } }
    expect(view([file, ex]).story.counts.claims).toBe(0)
    expect(view([file, ex, { id: 3, at: ex.at, initials: 'AJ', act: { kind: 'restore', reportId: 'R-001' } }]).story.counts.claims).toBe(1)
  })
})

describe('standing per report', () => {
  const ex = (k: string, start: number) => EXAMPLES.find((e) => e.key === k)!.reports.map((r, i) => ({ ...r, id: `R-00${start + i}`, example: true }))
  it('a pasted article is not pooled with an example filed before it', () => {
    const reports = [...ex('sourced', 1), rep('R-002', 'The ferry service will stop next month, sources say. A person familiar with the plans said fares would rise.')]
    const full = analyseStory(reports, new Set(), {})
    expect(focusStory(full, 'R-002', {})!.standing).toBe('Anonymous only')
    expect(focusStory(full, 'R-001', {})!.standing).toBe('Corroborated in the text')
    expect(full.trace.counts.reports).toBe(2)
  })
  it('the circle example: origin anonymous, repeats relayed, counted once across reports', () => {
    const full = analyseStory(ex('circle', 1), new Set(), {})
    expect(focusStory(full, 'R-001', {})!.standing).toBe('Anonymous only')
    expect(focusStory(full, 'R-002', {})!.standing).toBe('Relayed only')
    expect(full.trace.counts).toMatchObject({ reports: 5, tracedOrigins: 1 })
    expect(full.trace.links.some((l) => l.circular)).toBe(true)
    expect(focusStory(full, 'R-004', {})!.cautions.some((c) => c.kind === 'circular')).toBe(true)
  })
  it('re-marks apply to the focused report', () => {
    const reports = [rep('R-001', 'The ferry service will stop next month, sources say.')]
    const remarks = { 'R-001#0': { mark: 'first' as const, speaker: 'Ferry Board', at: '2026-12-12T11:00:00Z', initials: 'AJ' } }
    const full = analyseStory(reports, new Set(), remarks)
    expect(focusStory(full, 'R-001', remarks)!.standing).toBe('Single named source')
  })
})

describe('fiction labels per record', () => {
  it('a mixed session names only the built-in records', () => {
    const reports = [{ ...rep('R-001', 'x'), example: true }, rep('R-002', 'y'), { ...rep('R-003', 'z'), example: true }]
    expect([...fictionalIds(reports)]).toEqual(['R-001', 'R-003'])
    expect(fictionNotice(reports)).toBe('Contains fictional exercise records: R-001, R-003.')
  })
  it('a session of pasted reports only carries no fiction notice', () => {
    expect(fictionNotice([rep('R-001', 'x'), rep('R-002', 'y')])).toBeUndefined()
  })
  it('built-in examples avoid sensitive themes', () => {
    const all = EXAMPLES.flatMap((e) => e.reports.map((r) => r.text)).join(' ').toLowerCase()
    expect(all).not.toMatch(/virus|fever|vaccine|disease|weapon|election|bomb|murder/)
  })
})

describe('desk switcher', () => {
  it('reads VITE_DESKS, all desks when unset', () => {
    expect([...builtDesks(undefined)].sort()).toEqual(['check', 'registry', 'response'])
    expect([...builtDesks('registry, check')].sort()).toEqual(['check', 'registry'])
  })
})

describe('analyst confidence per report', () => {
  const at = (n: number) => `2026-12-12T11:0${n}:00Z`
  const e = (id: number, act: Entry['act']): Entry => ({ id, at: at(id), initials: 'AJ', act })
  const lib = e(1, { kind: 'file', reports: [rep('R-001', 'The library will close early on Friday, the council said.')], label: 'test' })
  const high = e(2, { kind: 'confidence', level: 'high', reportId: 'R-001' })
  const garden = e(3, { kind: 'file', reports: [rep('R-002', 'The community garden opens on Saturday, its volunteers said.')], label: 'test' })
  const low = e(4, { kind: 'confidence', level: 'low', reportId: 'R-002' })

  it('two reports keep different confidence', () => {
    const d = derive([lib, high, garden, low])
    expect(d.confidence['R-001']).toMatchObject({ level: 'high', initials: 'AJ', at: at(2) })
    expect(d.confidence['R-002']).toMatchObject({ level: 'low', at: at(4) })
  })
  it('a newly filed report starts unset', () => {
    expect(derive([lib, high, garden]).confidence['R-002']).toBeUndefined()
  })
  it('undo restores the previous confidence of that report only', () => {
    const moderate = e(5, { kind: 'confidence', level: 'moderate', reportId: 'R-002' })
    const undo = e(6, { kind: 'undo', target: 5 })
    const d = derive([lib, high, garden, low, moderate, undo])
    expect(d.confidence['R-002'].level).toBe('low')
    expect(d.confidence['R-001'].level).toBe('high')
    expect(derive([lib, high, e(3, { kind: 'undo', target: 2 })]).confidence['R-001']).toBeUndefined()
  })
  it('excluding and restoring keeps the stored confidence', () => {
    const d = derive([lib, high, e(3, { kind: 'exclude', reportId: 'R-001' }), e(4, { kind: 'restore', reportId: 'R-001' })])
    expect(d.confidence['R-001'].level).toBe('high')
  })
  it('a legacy entry without a report id is ignored', () => {
    const legacy = e(2, { kind: 'confidence', level: 'high' })
    expect(() => view([lib, legacy, garden])).not.toThrow()
    expect(derive([lib, legacy, garden]).confidence).toEqual({})
  })
  it('survives a round trip through the serialised log', () => {
    const log = [lib, high, garden, low]
    const back = JSON.parse(JSON.stringify(log)) as Entry[]
    expect(derive(back).confidence).toEqual(derive(log).confidence)
  })
})
