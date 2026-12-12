import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ANALYST_INITIALS, echoCase } from '../case'
import { demoUrl, endDemo, exampleDesk, resetDesk, startDemo, suspendEdit, type PendingEdit, type Session } from './demoSession'
import { addFolder, changeSession, decodeFolder, exampleId, folderId, openWorkspace, persistChanges, selectFolder, type Folder } from './caseShelf'
import type { CaseFile, Item } from '../engine/types'
import { requestSuggestions } from '../case/suggestions'
import { describe, issuedIds, previousView, view, type Act, type Entry } from './log'

const STORE = 'echo-log-v1'

function load(): Entry[] {
  try {
    const raw = localStorage.getItem(STORE)
    const entries = raw ? (JSON.parse(raw) as Entry[]) : []
    if (!Array.isArray(entries)) return []
    // Earlier desks persisted typed records without an analyst's evidence decision.
    // Keep their text and IDs. Never infer confirmation from a document type on reload.
    for (const { act } of entries) {
      if (act.kind !== 'add' || !act.label.startsWith('a typed ')) continue
      for (const item of act.items) {
        if (item.type === 'internal' || item.type === 'statement') item.review ??= {}
      }
    }
    return entries
  } catch {
    return []
  }
}

/** The whole session: the case file plus the analyst log. Everything on screen is derived from these two. */
export function useEcho() {
  const [workspace, setWorkspace] = useState(() => openWorkspace(location.href, load()))
  const { session, selected, folders, warning } = workspace
  const setSession = useCallback((update: (state: Session) => Session) => {
    const now = new Date().toISOString()
    setWorkspace(state => changeSession(state, update(state.session), now))
  }, [])
  const { entries, pendingEdit } = session
  const demo = !!session.parked
  const working = exampleDesk(session)
  const base = session.imported?.file ?? echoCase
  const custom = base !== echoCase
  const saved = useRef(workspace)
  const suspended = useRef(!!working.pendingEdit)
  // Never copy a demo log into the normal store, even on demo reset or exit.
  useLayoutEffect(() => {
    const old = saved.current
    saved.current = workspace
    try {
      if (working.entries !== exampleDesk(old.session).entries) {
        localStorage.setItem(STORE, JSON.stringify(working.entries))
      }
      persistChanges(old, workspace)
    } catch {
      if (!warning) queueMicrotask(() => setWorkspace(state => ({ ...state, warning: 'Could not save to this browser. Export your work before closing this tab.' })))
    }
  }, [workspace, working.entries, warning])
  useLayoutEffect(() => {
    if ((demo || session.imported) && working.pendingEdit) suspended.current = true
    if (suspended.current) {
      suspendEdit(working.pendingEdit)
      suspended.current = !!working.pendingEdit
    }
  }, [demo, session.imported, working.pendingEdit])

  const switchDemo = useCallback((enabled: boolean) => {
    const next = demoUrl(location.href, enabled)
    if (next !== location.href) {
      try {
        history.replaceState(history.state, '', next)
      } catch {
        // Some local-file viewers disallow URL rewriting. Keep the desk usable in place.
      }
    }
    setSession(enabled ? startDemo : endDemo)
  }, [setSession])
  const setPendingEdit = useCallback((edit?: PendingEdit) => {
    setSession(s => ({ ...s, pendingEdit: edit }))
  }, [setSession])
  const underlying = endDemo(session)
  const editing = !!underlying.pendingEdit || (!!warning && !!underlying.entries.length)
  useEffect(() => {
    if (!editing) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [editing])

  const current = useMemo(() => view(base, entries), [base, entries])
  const caseFile = current.derived.file
  const claimVersion = current.derived.claimVersion
  const act = useCallback((a: Act) => {
    const at = new Date().toISOString()
    setSession(s => {
      const entry = { id: (s.entries.at(-1)?.id ?? 0) + 1, at, initials: ANALYST_INITIALS, act: a, claimVersion }
      return { ...s, entries: [...s.entries, entry] }
    })
  }, [setSession, claimVersion])

  const reset = useCallback(() => setSession(resetDesk), [setSession])

  const previous = useMemo(() => previousView(base, entries), [base, entries])
  const lines = useMemo(
    () =>
      entries.map((e) => ({
        entry: e,
        text: describe(e.act, entries),
        undone: current.derived.undone.has(e.id),
        canUndo: e.act.kind !== 'undo' && !current.derived.undone.has(e.id),
      })),
    [entries, current],
  )

  const issued = useMemo(() => issuedIds(entries), [entries])
  const example: Folder = {
    id: exampleId, name: 'Northbridge', file: echoCase, entries: working.entries, pendingEdit: working.pendingEdit,
    updatedAt: working.entries.at(-1)?.at ?? '',
  }
  const active = folders.find(f => f.id === selected) ?? example
  const add = (folder: Folder) => setWorkspace(state => addFolder(state, folder))
  const request = (id: string, items: Item[]) => {
    if (id === exampleId || location.protocol === 'file:') return
    setWorkspace(s => ({ ...s, folders: s.folders.map(f => f.id === id ? { ...f, requesting: true } : f) }))
    void requestSuggestions(items).then(suggestions => {
      // A reply arriving after a case switch must still belong to its original case.
      setWorkspace(s => ({ ...s, folders: s.folders.map(f => f.id === id ? { ...f, suggestions, requesting: false } : f) }))
    })
  }
  const loadCase = (file: CaseFile, name: string, askGemini: boolean) => {
    const id = folderId()
    add({ file, name: name.trim().slice(0, 80) || 'Untitled case', id, updatedAt: new Date().toISOString(), entries: [] })
    if (askGemini) request(id, file.items)
  }
  const importBackup = (text: string) => {
    const folder = decodeFolder(text, folderId(), true)
    add({ ...folder, updatedAt: new Date().toISOString() })
  }
  const duplicate = (folder: Folder) => add({
    ...folder, requesting: false, id: folderId(), name: folder.name.slice(0, 73) + ' (copy)', updatedAt: new Date().toISOString(),
  })
  const rename = (id: string, name: string) => {
    const updatedAt = new Date().toISOString()
    setWorkspace(s => ({ ...s, folders: s.folders.map(f => f.id === id ? { ...f, name: name.trim().slice(0, 80), updatedAt } : f) }))
  }
  const close = (id: string) => setWorkspace(s => ({
    ...(id === s.selected ? selectFolder(s, exampleId) : s), folders: s.folders.filter(f => f.id !== id),
  }))

  return {
    caseFile, entries, lines, current, previous, issued, act, reset, pendingEdit, setPendingEdit,
    demo, startDemo: () => switchDemo(true), endDemo: () => switchDemo(false),
    custom, sessionNamed: selected !== exampleId, loadCase, importBackup, duplicate, rename, close, active, warning, folders: [example, ...folders],
    select: (id: string) => setWorkspace(s => selectFolder(s, id)),
    requestSuggestions: () => { if (custom && !active.requesting) request(active.id, current.derived.items) },
  }
}

export type Echo = ReturnType<typeof useEcho>
