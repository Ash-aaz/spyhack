import { describe, expect, it } from 'vitest'
import { apply, start, total, type Action, type Desk } from '../src/desk'
import { exercise } from '../src/exercise'
import { alternatives, group, levelOf, rank, type CaseFile } from '../src/files'
import { impacts, serial } from '../src/records'
import { assess } from '../src/rules'
import { indicatorCopy, warningCopy } from '../src/warning'

// Scenario author's event key. It is outside src/ and never sent to the desk.
const events: number[][] = [
  [1, 5, 8, 12, 15, 18, 21, 25, 29, 32, 36, 40],
  [2, 26],
  [3, 11, 20, 34],
  [4, 9, 17, 27, 35],
  [6, 14, 23, 31],
  [7, 13, 19, 30, 38],
  [10, 22, 33, 39],
  [16, 24, 37], // The estates follow-up confirms the same works order.
  [28], // A separate reservation on a shared booking service.
]

function measure(files: CaseFile[]) {
  const clusters = new Map(files.flatMap(file => file.reports.map(r => [r.id, file.id] as const)))
  const truth = new Map(events.flatMap((set, i) => set.map(n => [serial('R', n), i] as const)))
  expect([...clusters.keys()].sort()).toEqual([...truth.keys()].sort())
  expect(total(files)).toBe(40)
  let hits = 0, separate = 0
  const falseJoins: string[] = [], misses: string[] = []
  for (const a of truth.keys()) for (const b of truth.keys()) {
    if (a >= b) continue
    const actual = truth.get(a) === truth.get(b)
    const predicted = clusters.get(a) === clusters.get(b)
    if (actual && predicted) hits++
    else if (predicted) falseJoins.push(a + '/' + b)
    else if (actual) misses.push(a + '/' + b)
    else separate++
  }
  return { hits, separate, falseJoins: falseJoins.sort(), misses: misses.sort() }
}

const time = new Date('2026-12-12T11:00:00Z')
const act = (desk: Desk, ...actions: Action[]) => actions.reduce((d, a) => apply(d, a, time), desk)
const initial = start(exercise)
const selected = (desk: Desk) => desk.files.find(f => f.id === desk.selected)!

describe('forty fictional reports', () => {
  it('holds a complete, disjoint answer key separate from the records', () => {
    expect(events.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1))
    expect(new Set(exercise.map(r => r.text)).size).toBe(40)
    expect(exercise.every(r => r.sender.endsWith('.example') || !r.sender)).toBe(true)
  })
  it('counts the wrong joins and missed links across all 780 unordered pairs', () => {
    const result = measure(initial.files)
    console.log('Pair audit', result)
    expect(result).toEqual({
      hits: 106, separate: 668,
      falseJoins: ['R-003/R-028', 'R-011/R-028', 'R-020/R-028', 'R-028/R-034'],
      misses: ['R-016/R-037', 'R-024/R-037'],
    })
    expect(measure(group([...exercise].reverse()))).toEqual(result)
    expect(initial.files).toHaveLength(9)
  })
  it('surfaces a reported disclosure ahead of twelve routine messages', () => {
    const top = selected(initial)
    expect(top.id).toBe('C-002')
    expect(top.reports).toHaveLength(2)
    expect(assess(top.reports)).toMatchObject({ level: 'Immediate', report: { id: 'R-026' }, text: impacts.shared })
    const busiest = rank(initial.files, true)[0]
    expect(busiest.reports).toHaveLength(12)
    expect(levelOf(busiest)).toBe('Routine')
  })
  it('offers wording as a possible link with no automatic merge', () => {
    const selected = initial.files.find(f => f.id === 'C-008')!
    expect(alternatives(selected, initial.files)[0]).toMatchObject({ file: { id: 'C-009' }, marks: ['wording'] })
  })
  it('repairs both mistakes by hand and can reverse each decision', () => {
    const corrected = act(initial,
      { kind: 'select', id: 'C-003' },
      { kind: 'split', reportId: 'R-028', note: 'Separate library reservation confirmed.' },
      { kind: 'select', id: 'C-008' },
      { kind: 'merge', fileId: 'C-009', note: 'Same works order confirmed.' },
    )
    expect(measure(corrected.files)).toEqual({ hits: 108, separate: 672, misses: [], falseJoins: [] })
    expect(act(corrected, { kind: 'undo' }).files).toHaveLength(10)
    const reversed = act(corrected, { kind: 'undo' }, { kind: 'undo' })
    expect(reversed.files).toEqual(initial.files)
    expect(reversed.log.map(l => l.undoOf)).toEqual([undefined, undefined, 2, 1])
  })
  it('drops stale approvals, edits and priority overrides on a split and restores them on undo', () => {
    const before = act(initial,
      { kind: 'rank', level: 'Priority', note: 'Under direct review.' },
      { kind: 'edit', text: 'Please consult the service desk about R-026.' },
      { kind: 'approve' })
    const split = act(before, { kind: 'split', reportId: 'R-026', note: 'Different case confirmed.' })
    const old = split.files.find(f => f.id === before.selected)!
    expect(old.approved || old.draft || old.override).toBeUndefined()
    expect(warningCopy(old)).not.toContain('R-026')
    expect(indicatorCopy(old)).not.toContain('R-026')
    expect(levelOf(old)).toBe('Priority')
    expect(levelOf(selected(split))).toBe('Immediate')
    expect(act(split, { kind: 'undo' }).files).toEqual(before.files)
  })
})
