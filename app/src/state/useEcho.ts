import { useCallback, useEffect, useMemo, useState } from 'react'
import { ANALYST_INITIALS, echoCase } from '../case'
import { describe, issuedIds, previousView, view, type Act, type Entry } from './log'

const STORE = 'echo-log-v1'

interface PendingEdit {
  key: string
  text: string
  base: string
}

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

function save(entries: Entry[]) {
  try {
    localStorage.setItem(STORE, JSON.stringify(entries))
  } catch {
    // Storage is optional. The exercise still runs without it.
  }
}

/** The whole session: the case file plus the analyst log. Everything on screen is derived from these two. */
export function useEcho() {
  const [entries, setEntries] = useState<Entry[]>(load)
  // Leaving a desk unmounts the whole app. Only saved wording belongs in the case log.
  const [pendingEdit, setPendingEdit] = useState<PendingEdit>()
  const editing = !!pendingEdit
  useEffect(() => {
    if (!editing) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [editing])

  const act = useCallback((a: Act) => {
    setEntries((prev) => {
      const next = [...prev, { id: (prev[prev.length - 1]?.id ?? 0) + 1, at: new Date().toISOString(), initials: ANALYST_INITIALS, act: a }]
      save(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    save([])
    setPendingEdit(undefined)
    setEntries([])
  }, [])

  const current = useMemo(() => view(echoCase, entries), [entries])
  const previous = useMemo(() => previousView(echoCase, entries), [entries])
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

  return { caseFile: echoCase, entries, lines, current, previous, issued, act, reset, pendingEdit, setPendingEdit }
}

export type Echo = ReturnType<typeof useEcho>
