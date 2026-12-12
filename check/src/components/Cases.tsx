import { useRef, useState } from 'react'
import { EXAMPLES } from '../examples.ts'
import { firstWords } from '../lib/text.ts'
import { caseName, exportCase, FILE_LIMIT, fileReports, importCase, pasteReports, type CaseData, type CheckCase } from '../state/cases.ts'
import { derive } from '../state/log.ts'
import type { Check } from '../state/useCheck.ts'
import { HAS_MEDIA, MediaIntake, SourceFields } from './Register.tsx'

type Way = 'text' | 'link' | 'media'
const WAYS: { id: Way; label: string }[] = [
  { id: 'text', label: 'Paste text' },
  { id: 'link', label: 'Link' },
  { id: 'media', label: 'File' },
]

/**
 * The Add step. With no case open, filing a report opens a new case; with a case open, it adds to it.
 * A pasted case file (JSON) is recognised and opened as a case.
 */
export function NewCase({ check, onOpen, onFiled, onCancel, adding }: { check: Check; onOpen: (data: CaseData) => void; onFiled: (id: string) => void; onCancel?: () => void; adding?: boolean }) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [way, setWay] = useState<Way>('text')
  const [multiple, setMultiple] = useState(false)
  const [sample, setSample] = useState(EXAMPLES[0])
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const examples = sample.reports.map(report => ({ ...report, example: true }))
  const useExample = () => onOpen({
    name: sample.title, entries: fileReports([], examples, 'fictional example').entries,
  })
  const download = JSON.stringify({ name: sample.title, records: examples }, null, 2)
  const file: Check['file'] = adding ? check.file : (reports, label) => {
    const result = fileReports([], reports, label)
    onOpen({ name: caseName(name), entries: result.entries })
    return result.ids
  }

  async function readFile(f: File) {
    setReading(true)
    setError('')
    try {
      if (f.size > FILE_LIMIT) throw new Error('Choose a JSON file up to 1 MB.')
      const imported = importCase(await f.text())
      onOpen(imported)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this file.')
    } finally {
      setReading(false)
    }
  }

  function submit(form: HTMLFormElement) {
    try {
      if (text.trim().startsWith('{')) {
        const imported = importCase(text)
        onOpen({ ...imported, name: name.trim() || imported.name })
        return
      }
      const fields = new FormData(form)
      const reports = pasteReports(text, multiple, String(fields.get('source') ?? ''), String(fields.get('url') ?? ''))
      if (adding) onFiled(check.file(reports, 'typed by the analyst')[0])
      else onOpen({ name: caseName(name), entries: fileReports([], reports, 'typed by the analyst').entries })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your reports and try again.')
    }
  }

  return (
    <section className="step add-step" aria-labelledby="add-title">
      <div>
        <h2 id="add-title" className="step-title">{adding ? 'Add another report' : 'Check the sources in a story'}</h2>
        <p className="check-intro">{adding ? 'Compare its sources with the other reports in this case.' : 'Add a story or try the example to see what to verify before sharing it.'}</p>
      </div>
      <div className="add-card">
        {HAS_MEDIA && (
          <div role="radiogroup" aria-label="How to add the report" className="segmented">
            {WAYS.map(w => (
              <button key={w.id} type="button" role="radio" aria-checked={way === w.id} onClick={() => { setWay(w.id); setError('') }}>{w.label}</button>
            ))}
          </div>
        )}
        {way === 'text' ? (
          <form onSubmit={e => { e.preventDefault(); submit(e.currentTarget) }}>
            <label className="field check-paste">
              <span className="sr-only">Report text</span>
              <textarea rows={7} value={text} onChange={e => { setText(e.target.value); setError('') }}
                placeholder="Paste the article or post here" />
            </label>
            <label className="note"><input type="checkbox" checked={multiple} onChange={e => setMultiple(e.target.checked)} /> This is several reports, split at blank lines or a line of ---</label>
            {!multiple && <SourceFields />}
            {error && <p role="alert" className="note">{error}</p>}
            <div className="add-actions">
              <button type="submit" className="btn btn-primary" disabled={reading || !text.trim()}>Read it</button>
              {!adding && !text.trim() && <button type="button" className="link" disabled={reading} onClick={useExample}>Try the example</button>}
              {onCancel && <button type="button" className="link" onClick={onCancel}>Cancel</button>}
            </div>
          </form>
        ) : (
          <MediaIntake check={{ ...check, file }} mode={way} onFiled={onFiled} />
        )}
      </div>
      <details className="add-more">
        <summary>More: examples, case files{adding ? '' : ', case name'}</summary>
        <div>
          <p>Try a fictional example that follows one story through the outlets that repeat it.</p>
          <div className="add-actions">
            <label className="field">
              <span className="sr-only">Fictional case</span>
              <select value={sample.key} onChange={e => setSample(EXAMPLES.find(ex => ex.key === e.target.value)!)}>
                {EXAMPLES.map(ex => <option key={ex.key} value={ex.key}>{ex.title}</option>)}
              </select>
            </label>
            <button type="button" className="btn" disabled={reading} onClick={useExample}>Use example</button>
            <a className="link" download="check-example.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(download)}>Download example JSON</a>
          </div>
          <label className="file-pick">
            <span>Open a case file (JSON, up to 1 MB). You can also paste one into the text box.</span>
            <input type="file" accept=".json,application/json" disabled={reading} onChange={e => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void readFile(f)
            }} />
          </label>
          {!adding && (
            <label className="field">
              <span>Case name</span>
              <input value={name} maxLength={100} placeholder="Untitled case" onChange={e => setName(e.target.value)} />
            </label>
          )}
          <p className="note" role="status">{reading ? 'Reading file…' : 'Cases stay in this browser. Export a copy from Open cases to use it elsewhere.'}</p>
        </div>
      </details>
    </section>
  )
}

function downloadCase(item: CheckCase) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([exportCase(item)], { type: 'application/json' }))
  link.download = item.name.replace(/[^\p{L}\p{N}._ -]+/gu, '_') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

type Edit = { id: number; mode: 'rename' | 'close' }

export function OpenCases({ check, onSwitch, onNew }: { check: Check; onSwitch: () => void; onNew: () => void }) {
  const panel = useRef<HTMLDialogElement>(null)
  const [edit, setEdit] = useState<Edit>()
  const [visible, setVisible] = useState(false)
  function finish(action: () => void) {
    action()
    panel.current?.close()
  }
  return (
    <>
      <button type="button" className="menu-item" aria-haspopup="dialog" onClick={() => {
        setVisible(true)
        panel.current?.showModal()
      }}>Open cases <span aria-hidden="true">({check.cases.length})</span></button>
      <dialog ref={panel} className="check-files" aria-labelledby="open-cases"
        onClose={() => { setVisible(false); setEdit(undefined) }}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <section>
          <header>
            <h2 id="open-cases">Open cases</h2>
            <button className="link" type="button" onClick={() => panel.current?.close()}>Close</button>
          </header>
          <button type="button" className="btn" onClick={() => finish(onNew)}>New case</button>
          {!check.cases.length && <p>No cases saved yet.</p>}
          <ol>
            {visible && check.cases.map(item => {
              const active = item.id === check.active?.id
              const reports = derive(item.entries).reports
              const mode = edit?.id === item.id ? edit.mode : undefined
              return (
                <li key={item.id}>
                  <button type="button" className="check-file-name" aria-current={active || undefined}
                    onClick={() => finish(() => { check.select(item); onSwitch() })}>
                    <strong>{item.name}</strong>
                    <span className="label">{active && 'Current · '}{reports.length} {reports.length === 1 ? 'report' : 'reports'}</span>
                  </button>
                  {reports.length > 0 && <p className="typed">{firstWords(reports[0].text, 7)}</p>}
                  {mode === 'rename' ? (
                    <form onSubmit={e => {
                      e.preventDefault()
                      check.rename(item.id, String(new FormData(e.currentTarget).get('name')))
                      setEdit(undefined)
                    }}>
                      <label className="field"><span>Case name</span><input name="name" defaultValue={item.name} maxLength={100} /></label>
                      <div className="check-case-actions">
                        <button type="submit" className="btn">Save</button>
                        <button type="button" className="link" onClick={() => setEdit(undefined)}>Cancel</button>
                      </div>
                    </form>
                  ) : mode === 'close' ? (
                    <div>
                      <p role="alert">Remove “{item.name}” and its analyst log from Open cases? Export a copy first if you need it.</p>
                      <div className="check-case-actions">
                        <button type="button" className="btn" onClick={() => {
                          check.close(item.id)
                          setEdit(undefined)
                          if (active) finish(onSwitch)
                        }}>Delete case</button>
                        <button type="button" className="link" onClick={() => setEdit(undefined)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="check-case-actions">
                      <button type="button" className="link" onClick={() => setEdit({ id: item.id, mode: 'rename' })}>Rename</button>
                      <button type="button" className="link" onClick={() => finish(() => {
                        check.create({ ...item, name: item.name.slice(0, 93) + ' (copy)' })
                        onSwitch()
                      })}>Duplicate</button>
                      <button type="button" className="link" onClick={() => downloadCase(item)}>Export</button>
                      <button type="button" className="link" onClick={() => setEdit({ id: item.id, mode: 'close' })}>Close case</button>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      </dialog>
    </>
  )
}
