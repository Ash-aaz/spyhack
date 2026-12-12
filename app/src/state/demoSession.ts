import type { Entry } from './log'
import type { CaseFile } from '../engine/types'

export interface PendingEdit {
  key: string
  text: string
  base: string
}

interface Desk {
  entries: Entry[]
  pendingEdit?: PendingEdit
  imported?: { file: CaseFile; example: Desk }
}

/** Only the active desk is shown. A demo keeps the entire working desk out of its log. */
export interface Session extends Desk {
  parked?: Desk
}

export function startDemo(session: Session): Session {
  return { entries: [], parked: session.parked ?? session }
}

export function endDemo(session: Session): Session {
  return session.parked ?? session
}

/** The case shelf owns saved folders. The active desk always retains the separate example. */
export function loadCase(session: Session, file: CaseFile): Session {
  const active = endDemo(session)
  return { entries: [], imported: { file, example: active.imported?.example ?? active } }
}

export function exampleDesk(session: Session): Session {
  const active = endDemo(session)
  return active.imported?.example ?? active
}

export function resetDesk(session: Session): Session {
  if (session.parked) return { entries: [], parked: session.parked }
  if (session.imported) return { entries: [], imported: session.imported }
  return { entries: [] }
}

export function openSession(href: string, entries: Entry[], pendingEdit?: PendingEdit): Session {
  const desk = { entries, pendingEdit }
  return new URL(href).searchParams.get('demo') === '1' ? startDemo(desk) : desk
}

export function demoUrl(href: string, demo: boolean) {
  const url = new URL(href)
  if (demo) url.searchParams.set('demo', '1')
  else url.searchParams.delete('demo')
  return url.href
}

// A suspended, unfinished edit belongs to this tab only. It is never an analyst log entry.
const draftKey = 'echo-suspended-edit-v1'

export function readSuspendedEdit(): PendingEdit | undefined {
  try {
    const raw = sessionStorage.getItem(draftKey)
    if (!raw) return
    const edit = JSON.parse(raw)
    if (typeof edit?.key === 'string' && typeof edit.text === 'string' && typeof edit.base === 'string') return edit
  } catch {
    // Private and local-file browsers may disable storage.
  }
}

export function suspendEdit(edit?: PendingEdit) {
  try {
    if (edit) sessionStorage.setItem(draftKey, JSON.stringify(edit))
    else sessionStorage.removeItem(draftKey)
  } catch {
    // In-place switching still retains the working desk in memory.
  }
}
