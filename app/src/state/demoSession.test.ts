import { afterEach, describe, expect, it, vi } from 'vitest'
import { echoCase, presetItems } from '../case'
import { demoUrl, endDemo, exampleDesk, loadCase, openSession, readSuspendedEdit, resetDesk, startDemo, suspendEdit, type Session } from './demoSession'
import { issuedIds, view, type Act, type Entry } from './log'

const home = 'https://echo.example/registry/?from=cover#trace'
const at = '2026-12-12T12:00:00Z'
const entry = (id: number, act: Act): Entry => ({ id, at, initials: 'AJ', act })
const draft = { key: 'action', text: 'Unfinished analyst wording.', base: 'Original action.' }
const copies = presetItems(echoCase, echoCase.presets.find(p => p.id === 'copies')!, echoCase.items, new Date(at))
const entries = [
  entry(1, { kind: 'add', items: copies, label: 'copies' }),
  entry(2, { kind: 'exclude', itemId: 'E-001' }),
  entry(3, { kind: 'undo', target: 2 }),
]
entries.push(entry(4, { kind: 'approve', signature: view(echoCase, entries).signature }))

afterEach(() => vi.unstubAllGlobals())

describe('isolated Registry demo', () => {
  it('keeps custom work in memory, separated from both the example and the guided demo', () => {
    const working = openSession(home, entries, draft)
    const file = { ...echoCase, title: 'A different file', presets: [] }
    const custom = loadCase(working, file)
    const edited = { ...custom, entries: [entry(1, { kind: 'exclude', itemId: 'E-001' })] }
    const demo = startDemo(edited)
    expect(demo.imported).toBeUndefined()
    expect(endDemo(demo)).toBe(edited)
    expect(exampleDesk(demo)).toBe(working)
    expect(resetDesk(edited).imported?.file).toBe(file)
    expect(resetDesk(edited).entries).toEqual([])
    expect(exampleDesk(loadCase(edited, file))).toBe(working)
    expect(openSession(home, entries).imported).toBeUndefined()
  })
  it.each([home, 'file:///C:/Demo%20folder/Registry.html?from=cover#trace'])('switches just the demo flag on %s', href => {
    const link = demoUrl(href, true)
    expect(new URL(link).searchParams.get('demo')).toBe('1')
    expect(demoUrl(link, true)).toBe(link)
    expect(demoUrl(link, false)).toBe(href)
    expect(openSession(href, entries).parked).toBeUndefined()
    expect(openSession(link, entries).parked?.entries).toBe(entries)
    expect(openSession(link.replace('demo=1', 'demo=0'), entries).entries).toBe(entries)
  })

  it('opens with the 24 original records and restores the exact case, approval, undo and draft', () => {
    const working = openSession(home, entries, draft)
    const demo = startDemo(working)
    expect(view(echoCase, demo.entries).derived.items).toHaveLength(24)
    expect(demo.pendingEdit).toBeUndefined()
    expect(issuedIds(demo.entries)).toEqual([])
    const changed: Session = {
      ...demo, pendingEdit: { ...draft, text: 'Demo only.' },
      entries: [entry(1, { kind: 'exclude', itemId: 'E-023' })],
    }
    for (const trial of [changed, startDemo(changed), resetDesk(changed)]) {
      expect(trial.parked?.entries).toBe(entries)
      const restored = endDemo(trial)
      expect(restored).toBe(working)
      expect(restored.pendingEdit).toBe(draft)
      const current = view(echoCase, restored.entries)
      expect(current.derived.items).toHaveLength(34)
      expect(current.derived.undone.has(2)).toBe(true)
      expect(current.derived.excluded.size).toBe(0)
      expect(current.approved).toBe(true)
    }
    expect(startDemo(changed).entries).toEqual([])
    expect(resetDesk(changed)).toEqual(demo)
    expect(resetDesk(working)).toEqual({ entries: [] })
  })

  it('starts clean on demo reload and recovers only the working edit in that tab', () => {
    const tab = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => tab.get(key),
      setItem: (key: string, value: string) => tab.set(key, value),
      removeItem: (key: string) => tab.delete(key),
    })
    const saved = JSON.stringify(entries)
    suspendEdit(draft)
    const reload = openSession(demoUrl(home, true), JSON.parse(saved), readSuspendedEdit())
    expect(reload.entries).toEqual([])
    expect(reload.pendingEdit).toBeUndefined()
    expect(endDemo(reload)).toEqual({ entries, pendingEdit: draft })
    expect(JSON.stringify(endDemo(reload).entries)).toBe(saved)
    suspendEdit(undefined)
    expect(readSuspendedEdit()).toBeUndefined()
  })

  it('can enter, reset and leave in memory when browser storage is blocked', () => {
    vi.stubGlobal('sessionStorage', undefined)
    suspendEdit(draft)
    expect(readSuspendedEdit()).toBeUndefined()
    const working = openSession(home, entries, draft)
    expect(endDemo(resetDesk(startDemo(working)))).toBe(working)
  })
})
