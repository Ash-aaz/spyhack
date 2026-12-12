import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { echoCase } from '../case'
import { exampleCase, parseCase } from '../case/custom'
import {
  addFolder, changeSession, decodeFolder, encodeFolder, exampleId, openWorkspace, persistChanges,
  selectFolder, type Folder, type Workspace,
} from './caseShelf'
import { endDemo, exampleDesk, startDemo, suspendEdit } from './demoSession'
import { view, type Act, type Entry } from './log'

const home = 'https://echo.example/registry/'
const at = '2026-12-12T15:00:00Z'
const draft = { key: 'action', base: 'Check the rota.', text: 'Ask the duty librarian.' }
const entry = (id: number, act: Act, claimVersion = 0): Entry => ({ id, at, act, claimVersion, initials: 'AJ' })
const exclude = entry(1, { kind: 'exclude', itemId: 'E-001' })
const review: Act = {
  kind: 'review', itemId: 'E-003', claimId: 'C1', claimShort: 'Sunday opening',
  decision: 'direct', label: 'Direct support',
}

function folder(id: string, entries: Entry[] = []): Folder {
  return { id, name: 'Library ' + id, updatedAt: at, file: parseCase(exampleCase), entries }
}

function storage() {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { values.set(key, value) }),
    removeItem: (key: string) => values.delete(key),
  }
}

function save(previous: Workspace, next: Workspace) {
  persistChanges(previous, next)
  return next
}

beforeEach(() => {
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('sessionStorage', storage())
})
afterEach(() => vi.unstubAllGlobals())

describe('Registry case shelf', () => {
  it('restores three independent drafts and logs, keeping the selected case local to this tab', () => {
    suspendEdit(draft)
    const exampleLog = [exclude]
    let desk = openWorkspace(home, exampleLog)
    const ids = ['east', 'south', 'west']
    for (const [i, id] of ids.entries()) {
      desk = save(desk, addFolder(desk, folder(id)))
      const entries = [entry(1, { kind: 'exclude', itemId: 'E-00' + (i + 1) })]
      const pendingEdit = { ...draft, text: 'Contact ' + id }
      desk = save(desk, changeSession(desk, { ...desk.session, entries, pendingEdit }, at))
    }
    save(desk, selectFolder(desk, 'south'))
    const reloaded = openWorkspace(home, exampleLog)
    expect(reloaded.selected).toBe('south')
    expect(reloaded.folders).toHaveLength(3)
    for (const [i, id] of ids.entries()) {
      const { session } = selectFolder(reloaded, id)
      expect(session.pendingEdit).toEqual({ ...draft, text: 'Contact ' + id })
      expect(session.entries[0].act).toEqual({ kind: 'exclude', itemId: 'E-00' + (i + 1) })
    }
    expect(selectFolder(reloaded, exampleId).session).toEqual({ entries: exampleLog, pendingEdit: draft })
    expect(selectFolder(reloaded, 'missing')).toBe(reloaded)
    vi.stubGlobal('sessionStorage', storage())
    const otherTab = openWorkspace(home, exampleLog)
    expect(otherTab.selected).toBe(exampleId)
    expect(otherTab.folders).toHaveLength(3)
  })

  it('removes only the closed case and reopens the example when the active case is closed', () => {
    const empty = openWorkspace(home, [])
    const one = save(empty, addFolder(empty, folder('one')))
    const two = save(one, addFolder(one, folder('two')))
    const closed = { ...selectFolder(two, exampleId), folders: two.folders.filter(f => f.id !== 'two') }
    save(two, closed)
    const restored = openWorkspace(home, [])
    expect(restored.selected).toBe(exampleId)
    expect(restored.folders.map(f => f.id)).toEqual(['one'])
    expect(localStorage.setItem).toHaveBeenCalledTimes(2)
  })

  it('keeps a broken saved case intact while reopening its healthy neighbour', () => {
    let desk = openWorkspace(home, [])
    desk = save(desk, addFolder(desk, folder('one')))
    const key = localStorage.key(0)!
    save(desk, addFolder(desk, folder('two')))
    localStorage.setItem(key, '{broken')
    const reloaded = openWorkspace(home, [])
    expect(reloaded.warning).toMatch(/could not be opened/)
    expect(reloaded.folders.map(f => f.id)).toEqual(['two'])
    expect(localStorage.getItem(key)).toBe('{broken')
  })

  it('supports in-memory work and export when browser storage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined)
    vi.stubGlobal('sessionStorage', undefined)
    const empty = openWorkspace(home, [exclude])
    expect(empty.warning).toMatch(/Storage is unavailable/)
    const working = addFolder(empty, { ...folder('local'), pendingEdit: draft })
    expect(() => persistChanges(empty, working)).toThrow()
    expect(exampleDesk(working.session).entries).toEqual([exclude])
    expect(decodeFolder(encodeFolder(working.folders[0]), 'copy', true).pendingEdit).toEqual(draft)
  })

  it('never persists tutorial changes and can reload directly into the demo', () => {
    const empty = openWorkspace(home, [])
    const working = save(empty, addFolder(empty, { ...folder('working', [exclude]), pendingEdit: draft }))
    const demo = startDemo(working.session)
    const trial = changeSession(working, { ...demo, entries: [entry(1, { kind: 'exclude', itemId: 'E-024' })] }, at)
    save(working, trial)
    expect(localStorage.setItem).toHaveBeenCalledTimes(1)
    const reloaded = openWorkspace(home + '?demo=1', [])
    expect(reloaded.session.entries).toEqual([])
    expect(view(echoCase, reloaded.session.entries).derived.items).toHaveLength(24)
    expect(endDemo(reloaded.session)).toEqual(working.session)
    expect(exampleDesk(reloaded.session).entries).toEqual([])
  })
})

describe('case backups', () => {
  it.each([
    ['unknown format', { format: 'future' }],
    ['empty name', { name: ' ' }],
    ['invalid draft', { pendingEdit: { ...draft, key: 'missing' } }],
    ['missing records', { input: { records: [] } }],
    ['skipped entry', { entries: [entry(2, exclude.act)] }],
    ['invalid claim version', { entries: [exclude, entry(2, exclude.act, 1)] }],
    ['future undo', { entries: [entry(1, { kind: 'undo', target: 2 })] }],
    ['repeated undo', { entries: [exclude, entry(2, { kind: 'undo', target: 1 }), entry(3, { kind: 'undo', target: 1 })] }],
    ['duplicate record', { entries: [entry(1, { kind: 'add', items: [folder('one').file.items[0]], label: 'duplicate' })] }],
  ])('rejects %s', (_, patch) => {
    const backup = JSON.parse(encodeFolder(folder('source')))
    expect(() => decodeFolder(JSON.stringify({ ...backup, ...patch }), 'new', true)).toThrow(/invalid case or log/)
  })

  it('enforces the backup size in UTF-8 bytes', () => {
    const text = 'é'.repeat(1024 * 1024 + 1)
    expect(() => decodeFolder(text, 'new', true)).toThrow(/2 MiB/)
  })

  it('retains a locally signed cable on reload but requires a fresh signature on import', () => {
    const signed = folder('signed', [entry(1, review)])
    signed.entries.push(entry(2, { kind: 'approve', signature: view(signed.file, signed.entries).signature }))
    const raw = encodeFolder(signed)
    const local = decodeFolder(raw, 'signed')
    const copy = decodeFolder(raw, 'fresh-id', true)
    expect(view(local.file, local.entries).approved).toBe(true)
    expect(copy.id).toBe('fresh-id')
    expect(copy.entries[0]).toEqual(local.entries[0])
    expect(view(copy.file, copy.entries).approved).toBe(false)
    expect(copy.entries[1].act).toEqual({ kind: 'approve', signature: '' })
  })

  it('holds an added first-hand record from an older export until it has a review', () => {
    const source = folder('legacy')
    const item = { ...source.file.items[2], id: 'E-005', review: undefined, added: true }
    source.entries.push(entry(1, { kind: 'add', label: 'Older record', items: [item] }))
    const imported = decodeFolder(encodeFolder(source), 'copy', true)
    const result = view(imported.file, imported.entries)
    expect(result.derived.unverified.has(item.id)).toBe(true)
    expect(result.assessment.findings[0].firstHand).not.toContain(item.id)
  })
})

describe('review decisions on a saved case', () => {
  it('does not transfer a later C1 decision when its claim definition is undone', () => {
    const source = folder('review', [
      entry(1, review),
      entry(2, { kind: 'confidence', claimId: 'C1', claimShort: 'Sunday opening', level: 'high' }),
      entry(3, { kind: 'claims', question: 'Is there a Sunday shift?', claims: [{ name: 'Sunday shift', terms: ['Sunday'] }] }),
    ])
    const changed = view(source.file, source.entries)
    expect(changed.derived.items[2].review).toEqual({})
    expect(changed.derived.analystConfidence).toEqual({})
    source.entries.push(
      entry(4, { ...review, claimShort: 'Sunday shift', decision: 'against', label: 'Counterevidence' }, 3),
      entry(5, { kind: 'confidence', claimId: 'C1', claimShort: 'Sunday shift', level: 'low' }, 3),
      entry(6, {
        kind: 'add', label: 'Typed during the new assessment',
        items: [{ ...source.file.items[2], id: 'E-005', added: true, review: { C1: 'direct' } }],
      }, 3),
    )
    const revised = view(source.file, source.entries)
    expect(revised.derived.items[2].review).toEqual({ C1: 'against' })
    expect(revised.derived.items[4].review).toEqual({ C1: 'direct' })
    source.entries.push(entry(7, { kind: 'undo', target: 3 }, 3))
    const saved = decodeFolder(encodeFolder(source), 'review')
    const restored = view(saved.file, saved.entries)
    expect(restored.derived.file.claims[0].short).toBe('Sunday opening')
    expect(restored.derived.items[2].review).toEqual({ C1: 'direct' })
    expect(restored.derived.items[4].review).toEqual({})
    expect(restored.derived.unverified.has('E-005')).toBe(true)
    expect(restored.derived.analystConfidence).toEqual({ C1: 'high' })
  })

  it('requires explicit review each time an account becomes first-hand', () => {
    const source = folder('review')
    const mark = { kind: 'first-hand', itemId: 'E-001', value: true } as const
    const read = () => view(source.file, source.entries)
    source.entries.push(entry(1, mark))
    expect(read().derived.unverified.has(mark.itemId)).toBe(true)
    expect(read().assessment.findings[0].firstHand).toEqual([])
    source.entries.push(entry(2, { ...review, itemId: mark.itemId }))
    expect(read().assessment.findings[0].firstHand).toEqual([mark.itemId])
    source.entries.push(entry(3, { kind: 'approve', signature: read().signature }))
    expect(read().approved).toBe(true)
    source.entries.push(entry(4, { ...mark, value: false }))
    expect(read().assessment.findings[0].firstHand).toEqual([])
    expect(read().approved).toBe(false)
    source.entries.push(entry(5, mark))
    const restored = decodeFolder(encodeFolder(source), 'review')
    expect(view(restored.file, restored.entries).derived.unverified.has(mark.itemId)).toBe(true)
    expect(source.file.items[0].firstHand).toBeUndefined()
  })
})
