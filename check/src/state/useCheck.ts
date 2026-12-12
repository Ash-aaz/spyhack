import { useMemo, useRef, useState } from 'react'
import { addCase, append, caseName, fileReports, loadCases, saveCases, type CaseData, type CheckCase, type NewReport } from './cases.ts'
import { describe, previousView, view, type Act, type Entry } from './log.ts'

const empty: Entry[] = []

/** Everything on the desk is derived from the selected case's own analyst log. */
export function useCheck() {
  const [shelf, setShelf] = useState(() => loadCases())
  const latest = useRef(shelf)
  const { cases, warning } = shelf
  const active: CheckCase | undefined = cases[0]
  const entries = active?.entries ?? empty
  const save = (next: CheckCase[]) => {
    latest.current = saveCases(latest.current, next)
    setShelf(latest.current)
  }
  const create = (data: CaseData) => save(addCase(latest.current.cases, data))
  const select = (item: CheckCase) => save([item, ...cases.filter(c => c.id !== item.id)])
  const close = (id: number) => save(cases.filter(c => c.id !== id))
  const rename = (id: number, name: string) => save(cases.map(c => c.id === id ? { ...c, name: caseName(name) } : c))
  // An asynchronous check may finish after switching cases. Keep its entry in the original log.
  const update = (next: (log: Entry[]) => Entry[]) => {
    if (!active) return
    save(latest.current.cases.map(c => c.id === active.id ? { ...c, entries: next(c.entries) } : c))
  }
  const act = (action: Act) => update(log => append(log, action))

  function file(reports: NewReport[], label: string): string[] {
    let ids: string[] = []
    update(log => {
      const result = fileReports(log, reports, label)
      ids = result.ids
      return result.entries
    })
    return ids
  }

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

  return { entries, lines, current, previous, act, file, cases, active, warning, create, select, close, rename }
}

export type Check = ReturnType<typeof useCheck>
