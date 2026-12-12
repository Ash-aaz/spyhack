import { useState } from 'react'
import { parseCase } from './caseImport'
import { apply, start, type Action, type Desk } from './desk'
import { exercise } from './exercise'
import { invalidText, type Report } from './records'

const prefix = 'echo.response.v1.case.'
const activeKey = 'echo.response.v1.active'
export const nameLimit = 60
export const exampleName = 'Example case'

type Step = { selected: string, when: number, action: Action }
interface Source {
  name: string
  when: number
  reports: string
  actions: Step[]
  selected: string
}
export interface ResponseCase {
  id: string
  source: Source
  desk: Desk
  saved: boolean
}

export function nameError(name: string, cases: ResponseCase[], except?: string) {
  const key = name.trim().toLowerCase()
  if (!key || key.length > nameLimit || invalidText(name) || /[\r\n\t]/.test(name)
    || !/[\p{L}\p{N}]/u.test(key)) return 'Use a short case name with a letter or number.'
  if (key === exampleName.toLowerCase() || cases.some(item =>
    item.id !== except && item.source.name.toLowerCase() === key)) return 'This name is in use. Choose another.'
}

export function reportsJSON(reports: Report[]) {
  const ordered = [...reports].sort((a, b) => Number(a.id.slice(2)) - Number(b.id.slice(2)))
  const renumber = ordered.some(row => Number(row.id.slice(2)) > 999)
  return JSON.stringify(ordered.map(({ id, channel, impact, subject, sender, destination, text }, index) => ({
    id: renumber ? index + 1 : Number(id.slice(2)), channel, impact, subject, sender, destination, text,
  })), null, 2)
}

export function newCase(name: string, reports: Report[], when = Date.now()): ResponseCase {
  const desk = start(reports)
  return {
    id: crypto.randomUUID(), desk, saved: false,
    source: { name: name.trim(), when, reports: reportsJSON(reports), selected: desk.selected, actions: [] },
  }
}

// Rebuild state with the normal desk rules. Never trust stored markup, files,
// approvals or snapshots, and avoid saving a second copy of every Undo state.
export function restoreCase(id: string, raw: string): ResponseCase {
  const source: Source = JSON.parse(raw)
  if (typeof source.name !== 'string' || nameError(source.name, []) || typeof source.reports !== 'string'
    || !Array.isArray(source.actions) || !Number.isSafeInteger(source.when)) throw new Error('Invalid saved case.')
  let desk = start(parseCase(source.reports, new Date(source.when)))
  for (const { selected, when, action } of source.actions) {
    if (!Number.isSafeInteger(when) || !action || !['add', 'split', 'merge', 'rank', 'edit', 'approve', 'undo', 'keep-apart', 'adopt'].includes(action.kind)
      || (action.kind === 'adopt' && (typeof action.text !== 'string'
        || typeof action.reportId !== 'string' || typeof action.quote !== 'string'))
      || (action.kind === 'keep-apart' && typeof action.fileId !== 'string')
      || (action.kind === 'add' && typeof action.input?.impact !== 'string')
      || (action.kind === 'edit' && typeof action.text !== 'string')
      || (['rank', 'split', 'merge'].includes(action.kind) && (!('note' in action) || typeof action.note !== 'string'))) {
      throw new Error('Invalid saved decision.')
    }
    desk = apply(desk, { kind: 'select', id: selected }, new Date(when))
    desk = apply(desk, action, new Date(when))
  }
  desk = apply(desk, { kind: 'select', id: source.selected }, new Date(source.when))
  return { id, source, desk, saved: true }
}

function openBook() {
  const cases: ResponseCase[] = []
  let active = '', warning = ''
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue
      try {
        cases.push(restoreCase(key.slice(prefix.length), localStorage.getItem(key)!))
      } catch {
        warning = 'A saved case could not be opened. Its data was left untouched.'
      }
    }
    const last = localStorage.getItem(activeKey)
    if (last && cases.some(item => item.id === last)) active = last
  } catch {
    warning = 'Device storage unavailable. Custom cases will last only in this tab.'
  }
  return { cases, active, warning }
}

export function useCaseBook() {
  const [book, setBook] = useState(openBook)
  const [practice, setPractice] = useState(() => start(exercise))
  const current = book.cases.find(item => item.id === book.active)
  const desk = current?.desk ?? practice

  function update(cases: ResponseCase[], active = book.active) {
    let warning = book.warning
    if (active !== book.active) {
      try {
        if (active) localStorage.setItem(activeKey, active)
        else localStorage.removeItem(activeKey)
      } catch {
        warning = 'The current selection could not be saved on this device.'
      }
    }
    setBook({ cases, active, warning })
  }
  function save(item: ResponseCase, open = false) {
    let saved = false
    try {
      localStorage.setItem(prefix + item.id, JSON.stringify(item.source))
      saved = true
    } catch { /* Keep the new state available for export if storage is blocked or full. */ }
    const next = { ...item, saved }
    const cases = book.cases.some(c => c.id === item.id)
      ? book.cases.map(c => c.id === item.id ? next : c) : [...book.cases, next]
    update(cases, open ? item.id : book.active)
  }
  function dispatch(action: Action) {
    const time = new Date()
    const next = apply(desk, action, time)
    if (next === desk) return next
    if (!current) setPractice(next)
    else {
      const { source } = current
      const actions = action.kind === 'select' ? source.actions
        : [...source.actions, { selected: desk.selected, when: time.getTime(), action }]
      save({ ...current, desk: next, source: { ...source, actions, selected: next.selected } })
    }
    return next
  }
  function close(item: ResponseCase) {
    try {
      localStorage.removeItem(prefix + item.id)
    } catch {
      if (item.saved) return 'Could not remove the case from this device.'
    }
    update(book.cases.filter(c => c.id !== item.id), item === current ? '' : book.active)
  }
  return {
    ...book, current, desk, practice, dispatch, close,
    open: (id: string) => update(book.cases, id),
    add: (item: ResponseCase) => save(item, true),
    rename: (item: ResponseCase, name: string) => save({ ...item, source: { ...item.source, name: name.trim() } }),
    reset: () => setPractice(start(exercise)),
  }
}

export type CaseBook = ReturnType<typeof useCaseBook>
