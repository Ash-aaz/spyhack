import { echoCase } from '../case'
import { parseCase, rebuildClaims, serializeCase } from '../case/custom'
import type { CaseFile, Item } from '../engine/types'
import { endDemo, exampleDesk, loadCase, openSession, readSuspendedEdit, startDemo, type PendingEdit, type Session } from './demoSession'
import type { Entry } from './log'
import { validateSuggestions, type Suggestions } from '../case/suggestions'
import { validGrade } from './grades'

export interface Folder {
  id: string
  name: string
  updatedAt: string
  file: CaseFile
  entries: Entry[]
  pendingEdit?: PendingEdit
  suggestions?: Suggestions
  requesting?: boolean
}

export interface Workspace {
  session: Session
  folders: Folder[]
  selected: string
  warning?: string
}

const prefix = 'echo-registry-case-v1:'
const lastFolder = 'echo-registry-active-v1'
export const exampleId = 'northbridge'
const section = (value: string) => ['judgement', 'for', 'against', 'confidence', 'gaps', 'action'].includes(value)
const text = (s: unknown, limit = 200000): s is string => typeof s === 'string' && s.length <= limit
const dated = (iso: string) => text(iso, 40) && Number.isFinite(Date.parse(iso))
const decision = (s: unknown) => ['unverified', 'against', 'direct', 'denial'].includes(String(s))
const claim = (s: string) => /^C[1-3]$/.test(s)
const evidence = (s: string) => /^E-\d{3,6}$/.test(s)
const validName = (s: unknown) => text(s, 80) && !!s.trim()

function checkItem(item: Item) {
  return item && evidence(item.id) && text(item.text, 8000) && item.text.trim()
    && text(item.source?.name, 200) && ['unknown', 'A', 'B', 'C', 'D', 'E', 'F'].includes(item.source.reliability)
    && ['unknown', 'email', 'internal', 'statement', 'social', 'article'].includes(item.type)
    && (item.time === '' || dated(item.time)) && (item.url === undefined || text(item.url, 2048))
    && (item.handle === undefined || text(item.handle, 64)) && item.firstHand === undefined
    && (item.review === undefined || (item.review && typeof item.review === 'object'
      && Object.entries(item.review).every(([id, value]) => claim(id) && decision(value))))
}

// JSON backups may have been edited elsewhere. Never hydrate regular expressions, references,
// computed findings, active approvals or code from an external file.
function checkEntries(entries: Entry[], file: CaseFile) {
  if (!Array.isArray(entries) || entries.length > 3000) return false
  let total = file.items.length
  let length = file.items.reduce((sum, i) => sum + i.text.length, 0)
  const live = new Set(file.items.map(i => i.id))
  const undone = new Set<number>()
  return entries.every((entry, index) => {
    if (!entry || entry.id !== index + 1 || !dated(entry.at) || !text(entry.initials, 10) || !entry.act) return false
    if (entry.claimVersion && (entry.claimVersion >= entry.id || entries[entry.claimVersion - 1]?.act.kind !== 'claims')) return false
    const a = entry.act
    switch (a.kind) {
      case 'grade': return live.has(a.itemId) && validGrade(a)
      case 'claims':
        if (file === echoCase || !Array.isArray(a.claims) || !text(a.question, 200) || (a.suggestion !== undefined && !text(a.suggestion, 90))) return false
        rebuildClaims(file, a.claims, a.question)
        return true
      case 'model': return file !== echoCase && text(a.key, 90) && text(a.label, 100) && typeof a.accepted === 'boolean'
      case 'first-hand': return evidence(a.itemId) && typeof a.value === 'boolean'
      case 'exclude': case 'restore': return evidence(a.itemId)
      case 'confidence': return claim(a.claimId) && text(a.claimShort, 100) && ['low', 'moderate', 'high'].includes(a.level)
      case 'review': return evidence(a.itemId) && claim(a.claimId) && text(a.claimShort, 100) && text(a.label, 100) && decision(a.decision)
      case 'edit': return section(a.key) && text(a.heading, 100) && text(a.base) && text(a.text)
      case 'discard-edit': return section(a.key) && text(a.heading, 100)
      case 'add': {
        if (!text(a.label, 1000) || !Array.isArray(a.items) || !a.items.length || a.items.length > 60) return false
        for (const item of a.items) {
          if (!checkItem(item) || live.has(item.id)) return false
          live.add(item.id)
          total++
          length += item.text.length
        }
        return total <= 400 && length <= 300000
      }
      case 'approve': return text(a.signature, 600000)
      case 'undo': {
        const target = entries[a.target - 1]
        if (!Number.isInteger(a.target) || a.target <= 0 || a.target >= entry.id || undone.has(a.target) || target?.act.kind === 'undo') return false
        if (target.act.kind === 'add') for (const item of target.act.items) live.delete(item.id)
        undone.add(a.target)
        return true
      }
      default: return false
    }
  })
}

export function encodeFolder(folder: Folder) {
  const { name, updatedAt, file, entries, pendingEdit, suggestions } = folder
  const input = file === echoCase ? exampleId : serializeCase(file)
  return JSON.stringify({ format: 'echo-registry-v1', name, updatedAt, input, entries, pendingEdit, suggestions })
}

export function decodeFolder(raw: string, id: string, external = false): Folder {
  if (raw.length > 2 * 1024 * 1024 || new TextEncoder().encode(raw).length > 2 * 1024 * 1024) throw new Error('Backups must be 2 MiB or smaller.')
  try {
    const data = JSON.parse(raw)
    const { name, updatedAt, input, entries, pendingEdit } = data
    if (data.format !== 'echo-registry-v1' || !validName(name) || !dated(updatedAt)) throw new Error()
    const file = input === exampleId ? echoCase : parseCase(JSON.stringify(input))
    if (!checkEntries(entries, file)) throw new Error()
    if (pendingEdit !== undefined && (!section(pendingEdit.key) || !text(pendingEdit.text) || !text(pendingEdit.base))) throw new Error()
    if (external) {
      for (const { act } of entries as Entry[]) {
        if (act.kind === 'approve') act.signature = ''
        if (act.kind === 'add') for (const item of act.items) {
          if (item.type === 'internal' || item.type === 'statement') item.review ??= {}
        }
      }
    }
    const items = [...file.items, ...(entries as Entry[]).flatMap(e => e.act.kind === 'add' ? e.act.items : [])]
    const suggestions = data.suggestions && file !== echoCase ? validateSuggestions(data.suggestions, items) : undefined
    return { id, name, file, updatedAt, entries, pendingEdit, suggestions }
  } catch {
    throw new Error('This Registry backup contains an invalid case or log. Open an original export or import just the records.')
  }
}

export function folderId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
}

export function selectFolder(state: Workspace, id: string): Workspace {
  if (id === exampleId) return { ...state, selected: id, session: exampleDesk(state.session) }
  const folder = state.folders.find(f => f.id === id)
  if (!folder) return state
  const session = { ...loadCase(state.session, folder.file), entries: folder.entries, pendingEdit: folder.pendingEdit }
  return { ...state, selected: id, session }
}

export function addFolder(state: Workspace, folder: Folder): Workspace {
  return selectFolder({ ...state, folders: [folder, ...state.folders] }, folder.id)
}

export function changeSession(state: Workspace, session: Session, updatedAt: string): Workspace {
  const working = endDemo(session)
  if (!working.imported || working === endDemo(state.session)) return { ...state, session }
  const folders = state.folders.map(f => f.id === state.selected
    ? { ...f, entries: working.entries, pendingEdit: working.pendingEdit, updatedAt } : f)
  return { ...state, session, folders }
}

export function openWorkspace(href: string, entries: Entry[]): Workspace {
  const session = openSession(href, entries, readSuspendedEdit())
  let state: Workspace = { session, folders: [], selected: exampleId }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(prefix)) continue
      try {
        state.folders.push(decodeFolder(localStorage.getItem(key)!, key.slice(prefix.length)))
      } catch {
        state.warning = 'One saved case could not be opened. Its original data remains in this browser.'
      }
    }
    state.folders.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    const id = sessionStorage.getItem(lastFolder)
    if (id && state.folders.some(f => f.id === id)) {
      state = selectFolder(state, id)
      if (session.parked) state.session = startDemo(state.session)
    }
  } catch {
    state.warning = 'Storage is unavailable. Export a copy before leaving this tab.'
  }
  return state
}

// Only touch changed cases. In particular, a tutorial cannot overwrite the working log.
export function persistChanges(before: Workspace, next: Workspace) {
  if (before.selected !== next.selected) {
    if (next.selected === exampleId) sessionStorage.removeItem(lastFolder)
    else sessionStorage.setItem(lastFolder, next.selected)
  }
  if (before.folders === next.folders) return
  for (const old of before.folders) {
    if (!next.folders.some(f => f.id === old.id)) localStorage.removeItem(prefix + old.id)
  }
  for (const folder of next.folders) {
    if (before.folders.includes(folder)) continue
    const raw = encodeFolder(folder)
    if (new TextEncoder().encode(raw).length > 2 * 1024 * 1024) throw new Error('This case has exceeded the backup size limit.')
    localStorage.setItem(prefix + folder.id, raw)
  }
}
