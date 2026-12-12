import { useEffect, useRef, useState, type ComponentType } from 'react'
import { pasteReports } from '../state/cases.ts'
import type { Check } from '../state/useCheck.ts'
import { firstWords } from '../lib/text.ts'
import { FictionStamp } from './common.tsx'

type IntakeProps = { check: Check; onFiled: (id: string) => void }
// The text-only distribution does not ship the optional media reader.
const Intake = import.meta.glob<ComponentType<IntakeProps>>('./Intake.tsx', { eager: true, import: 'Intake' })['./Intake.tsx']

export function MediaIntake({ check, onFiled }: IntakeProps) {
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  if (!Intake) return null
  // A late response must not create or select a report after its form has closed.
  const file: Check['file'] = (reports, label) => mounted.current ? check.file(reports, label) : []
  return (
    <details className="check-source">
      <summary>Read a link, image or clip</summary>
      <Intake check={{ ...check, file }} onFiled={id => { if (mounted.current && id) onFiled(id) }} />
    </details>
  )
}

/** The register: one ruled line per filed report in this case. */
export function Register({ check, selected, onSelect }: { check: Check; selected?: string; onSelect: (id: string) => void }) {
  const { reports, excluded } = check.current.derived
  const [open, setOpen] = useState(reports.length === 0)

  return (
    <aside className="no-print flex min-h-0 flex-col border border-ink bg-folder">
      <div className="flex items-baseline justify-between border-b border-ink px-3 py-2">
        <h2 className="heading">Register</h2>
        <span className="typed">
          {reports.length} report{reports.length === 1 ? '' : 's'}
        </span>
      </div>
      <ol className="min-h-0 flex-1 overflow-y-auto">
        {reports.length === 0 && <li className="typed p-3">No reports remain. File a report to continue.</li>}
        {reports.map((r) => {
          const current = r.id === selected
          const out = excluded.has(r.id)
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-current={current || undefined}
                onClick={() => onSelect(r.id)}
                className={`block w-full border-b border-ink px-3 py-1 text-left ${current ? 'bg-ink text-sheet' : ''}`}
              >
                <span className="typed flex justify-between gap-2">
                  <b className={out ? 'line-through' : ''}>{r.id}</b>
                  <span className="truncate">{r.source}</span>
                </span>
                <span className="label flex justify-between gap-2">
                  <span className="truncate">{firstWords(r.text)}</span>
                  {r.example && <FictionStamp />}
                  {out && <span className={current ? 'italic' : 'pencil bg-sheet px-1'}>excluded</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flex max-h-[60%] flex-col gap-2 overflow-y-auto border-t border-ink p-2">
        <button type="button" className="btn btn-small w-full" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close the form' : 'File a report'}
        </button>
        {open && <FileForm check={check} onFiled={id => { onSelect(id); setOpen(false) }} />}
        {open && <MediaIntake check={check} onFiled={onSelect} />}
      </div>
    </aside>
  )
}

function FileForm({ check, onFiled }: { check: Check; onFiled: (id: string) => void }) {
  const [error, setError] = useState('')
  const [multiple, setMultiple] = useState(false)
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        try {
          const reports = pasteReports(String(data.get('text')), multiple, String(data.get('source') ?? ''), String(data.get('url') ?? ''))
          onFiled(check.file(reports, 'typed by the analyst')[0])
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Check the report text.')
        }
      }}
    >
      <label className="field">
        <span>Text (required)</span>
        <textarea name="text" rows={4} />
      </label>
      <label className="label"><input type="checkbox" checked={multiple} onChange={e => setMultiple(e.target.checked)} /> Split at blank lines or ---</label>
      {!multiple && <SourceFields />}
      {error && <p role="alert" className="label bg-sheet p-1">{error}</p>}
      <button type="submit" className="btn btn-primary">{multiple ? 'Add reports' : 'Add report'}</button>
    </form>
  )
}

export function SourceFields() {
  return (
    <details className="check-source">
      <summary>Source details (optional)</summary>
      <div>
        <label className="field"><span>Source name</span><input name="source" maxLength={200} /></label>
        <label className="field"><span>Address or URL</span><input name="url" maxLength={2048} /></label>
      </div>
    </details>
  )
}
