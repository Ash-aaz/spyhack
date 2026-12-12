import { useCallback, useMemo, useState } from 'react'
import type { Report } from '../engine/types.ts'
import { describe, nextReportNumber, previousView, reportId, view, type Act, type Entry } from './log.ts'

export const STORE = 'echo-check-v1'
export const ANALYST_INITIALS = 'AJ'

function load(): Entry[] {
  try {
    const raw = localStorage.getItem(STORE)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as Entry[]) : []
  } catch {
    return []
  }
}

function save(entries: Entry[]) {
  try {
    localStorage.setItem(STORE, JSON.stringify(entries))
  } catch {
    // Storage is optional. The check still runs without it, for this session only.
  }
}

/** The whole session: the analyst log. Everything on screen is derived from it. */
export function useCheck() {
  const [entries, setEntries] = useState<Entry[]>(load)

  const act = useCallback((a: Act) => {
    setEntries((prev) => {
      const next = [...prev, { id: (prev[prev.length - 1]?.id ?? 0) + 1, at: new Date().toISOString(), initials: ANALYST_INITIALS, act: a }]
      save(next)
      return next
    })
  }, [])

  /** File reports, numbering them R-001, R-002, ... Returns the IDs given. */
  const file = useCallback(
    (reports: Omit<Report, 'id'>[], label: string): string[] => {
      const start = nextReportNumber(entries)
      const withIds = reports.map((r, n) => ({ ...r, id: reportId(start + n) }))
      act({ kind: 'file', reports: withIds, label })
      return withIds.map((r) => r.id)
    },
    [entries, act],
  )

  const reset = useCallback(() => {
    save([])
    setEntries([])
  }, [])

  const current = useMemo(() => view(entries), [entries])
  const previous = useMemo(() => previousView(entries), [entries])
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

  return { entries, lines, current, previous, act, file, reset }
}

export type Check = ReturnType<typeof useCheck>
