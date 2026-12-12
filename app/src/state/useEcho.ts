import { useCallback, useMemo, useState } from 'react'
import { ANALYST_INITIALS, echoCase } from '../case'
import { describe, issuedIds, previousView, view, type Act, type Entry } from './log'

const STORE = 'echo-log-v1'

function load(): Entry[] {
  try {
    const raw = localStorage.getItem(STORE)
    return raw ? (JSON.parse(raw) as Entry[]) : []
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

  const act = useCallback((a: Act) => {
    setEntries((prev) => {
      const next = [...prev, { id: (prev[prev.length - 1]?.id ?? 0) + 1, at: new Date().toISOString(), initials: ANALYST_INITIALS, act: a }]
      save(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    save([])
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

  return { caseFile: echoCase, entries, lines, current, previous, issued, act, reset }
}

export type Echo = ReturnType<typeof useEcho>
