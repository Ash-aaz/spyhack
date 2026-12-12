import { useLayoutEffect, useRef, useState } from 'react'
import { encodeFolder, exampleId, type Folder } from '../state/caseShelf'
import { derive } from '../state/log'
import type { Echo } from '../state/useEcho'
import { echoCase } from '../case'
import { coldWarCase, coldWarName } from '../case/coldWar'
import './shelf.css'

function download(folder: Folder) {
  const url = URL.createObjectURL(new Blob([encodeFolder(folder)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = 'echo-registry-' + (folder.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'case') + '.json'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

interface ShelfProps {
  echo: Echo
  onClose: () => void
  onSwitch: () => void
  onNew: () => void
}

export function CaseShelf({ echo, onClose, onSwitch, onNew }: ShelfProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [action, setAction] = useState<{ folder: Folder; kind: 'rename' | 'close' }>()
  const [name, setName] = useState('')
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="folder-title" className="registry-shelf no-print"
      onClick={event => { if (event.target === ref.current && event.clientX > ref.current.getBoundingClientRect().right) onClose() }}
      onCancel={event => { event.preventDefault(); if (action) setAction(undefined); else onClose() }}>
      <header>
        <h2 id="folder-title" className="heading">Open cases</h2>
        <button className="btn btn-small" type="button" onClick={onClose}>Close panel</button>
      </header>
      <p>Registry saves each case in this browser. Export a backup to take it to another device. Imported briefs need fresh approval.</p>
      <button className="btn btn-primary" type="button" onClick={onNew}>New case</button>
      <button className="link mt-3 block text-left" type="button" onClick={() => {
        echo.loadCase(coldWarCase(), coldWarName, false)
        onSwitch()
      }}>Start a fictional Cold War case at Linden Crossing, 1962</button>
      <ul>{echo.folders.map(folder => {
        const active = folder.id === echo.active.id
        const current = folder.id === exampleId
        const count = derive(folder.file, folder.entries).items.length
        return <li key={folder.id} data-active={active}>
          <button type="button" className="shelf-select" aria-current={active || undefined}
            onClick={() => { if (!active) { echo.select(folder.id); onSwitch() } else onClose() }}>
            {folder.file === echoCase && <span className="stamp label">Fictional exercise</span>}
            <strong>{folder.name}</strong>
            <span className="label">{count} {count === 1 ? 'record' : 'records'} · {folder.updatedAt
              ? new Date(folder.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'Original file'}
              {active && ' · Current'}{folder.pendingEdit && ' · Draft'}</span>
          </button>
          {action?.folder.id !== folder.id ? <div className="shelf-actions">
            {!current && <button type="button" onClick={() => { setName(folder.name); setAction({ folder, kind: 'rename' }) }}>Rename</button>}
            <button type="button" onClick={() => { echo.duplicate(folder); onSwitch() }}>Duplicate</button>
            <button type="button" onClick={() => download(folder)}>Export</button>
            {!current && <button type="button" onClick={() => setAction({ folder, kind: 'close' })}>Close case</button>}
          </div> : action.kind === 'rename'
            ? <form className="shelf-actions" onSubmit={event => {
                event.preventDefault()
                if (name.trim()) { echo.rename(folder.id, name); setAction(undefined) }
              }}>
                <label className="field"><span>Case name</span><input autoFocus maxLength={80} required value={name} onChange={e => setName(e.target.value)} /></label>
                <button type="submit" disabled={!name.trim()}>Save name</button>
                <button type="button" onClick={() => setAction(undefined)}>Cancel</button>
              </form>
            : <div className="shelf-actions">
                <p role="alert">Delete “{folder.name}” and its log from this browser? You cannot undo this.</p>
                <button type="button" onClick={() => setAction(undefined)}>Keep case</button>
                <button type="button" onClick={() => {
                  echo.close(folder.id)
                  setAction(undefined)
                  if (active) onSwitch()
                }}>Delete case</button>
              </div>}
        </li>
      })}</ul>
    </dialog>
  )
}
