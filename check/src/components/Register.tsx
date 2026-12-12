import { useState } from 'react'
import { NO_SOURCE } from '../engine/types.ts'
import { EXAMPLES } from '../examples.ts'
import type { Check } from '../state/useCheck.ts'
import { firstWords } from '../lib/text.ts'
import { FictionStamp } from './common.tsx'
import { Intake } from './Intake.tsx'

/** The register: one ruled line per filed report, the form and the examples. */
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
        {reports.length === 0 && <li className="typed p-3">The register is empty, so file a report or load one of the examples to begin.</li>}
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
        {open && <FileForm check={check} onFiled={(id) => onSelect(id)} />}
        {open && <Intake check={check} onFiled={(id) => onSelect(id)} />}
        <Examples check={check} onFiled={onSelect} />
      </div>
    </aside>
  )
}

/** Paste any text: an article, a post, a forwarded message. */
function FileForm({ check, onFiled }: { check: Check; onFiled: (id: string) => void }) {
  const [text, setText] = useState('')
  const [source, setSource] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    if (!text.trim()) {
      setError('Text is needed. Paste the report and add it again.')
      return
    }
    const [id] = check.file([{ text, source: source.trim() || NO_SOURCE, url: url.trim() }], 'typed by the analyst')
    setText('')
    setSource('')
    setUrl('')
    setError('')
    onFiled(id)
  }

  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <label className="field">
        <span>Text (required)</span>
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="field">
        <span>Source name</span>
        <input value={source} placeholder={NO_SOURCE} onChange={(e) => setSource(e.target.value)} />
      </label>
      <label className="field">
        <span>Address or URL</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="label bg-sheet p-1">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary">
        Add report
      </button>
      <p className="label">Pasted text doesn't leave this browser, since our rules read it here and it's only kept in this browser's local storage.</p>
    </form>
  )
}

function Examples({ check, onFiled }: { check: Check; onFiled: (id: string) => void }) {
  return (
    <section className="box p-2">
      <div className="label mb-1">Fictional examples</div>
      <ul className="flex flex-col gap-1">
        {EXAMPLES.map((ex) => (
          <li key={ex.key}>
            <button
              type="button"
              className="btn btn-small w-full"
              title={ex.note}
              onClick={() => {
                const ids = check.file(
                  ex.reports.map((r) => ({ ...r, example: true })),
                  `example: ${ex.title.toLowerCase()}`,
                )
                if (ids.length) onFiled(ids[0])
              }}
            >
              Load: {ex.title}
            </button>
          </li>
        ))}
      </ul>
      {check.current.derived.reports.length > 0 && <p className="label mt-1">Examples are filed beside the reports already in the register, and each report still gets its own standing, but you can start a new case to clear the register first.</p>}
    </section>
  )
}
