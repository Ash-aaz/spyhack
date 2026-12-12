import { useRef, useState } from 'react'
import { EXAMPLES } from '../examples.ts'
import { firstWords } from '../lib/text.ts'
import { caseName, exportCase, FILE_LIMIT, fileReports, importCase, pasteReports, type CaseData, type CheckCase } from '../state/cases.ts'
import { derive } from '../state/log.ts'
import type { Check } from '../state/useCheck.ts'
import { MediaIntake, SourceFields } from './Register.tsx'

type Format = 'single' | 'multiple' | 'json'

export function NewCase({ check, onOpen, onCancel }: { check: Check; onOpen: (data: CaseData) => void; onCancel?: () => void }) {
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [format, setFormat] = useState<Format>('single')
  const [sample, setSample] = useState(EXAMPLES[0])
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const examples = sample.reports.map(report => ({ ...report, example: true }))
  const download = JSON.stringify({ name: sample.title, records: examples }, null, 2)
  const file: Check['file'] = (reports, label) => {
    const result = fileReports([], reports, label)
    onOpen({ name: caseName(name), entries: result.entries })
    return result.ids
  }

  async function readFile(file: File) {
    setReading(true)
    setError('')
    try {
      if (file.size > FILE_LIMIT) throw new Error('Choose a JSON file up to 1 MB.')
      const json = await file.text()
      const imported = importCase(json)
      setFormat('json')
      setText(json)
      setName(imported.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this file.')
    } finally {
      setReading(false)
    }
  }

  function submit(form: HTMLFormElement) {
    try {
      if (format === 'json') {
        const imported = importCase(text)
        onOpen({ ...imported, name: name.trim() || imported.name })
      } else {
        const fields = new FormData(form)
        const reports = pasteReports(text, format === 'multiple', String(fields.get('source') ?? ''), String(fields.get('url') ?? ''))
        onOpen({ name: caseName(name), entries: fileReports([], reports, 'typed by the analyst').entries })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your reports and try again.')
    }
  }

  return (
    <main className="check-start">
      <section aria-labelledby="new-case">
        <h2 id="new-case">New case</h2>
        <p>Paste a report to see who each sentence cites. Add more reports to trace a story back to its sources.</p>
        <form onSubmit={e => { e.preventDefault(); submit(e.currentTarget) }}>
          <label className="field">
            <span>Case name</span>
            <input value={name} maxLength={100} placeholder="Untitled case" onChange={e => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Input format</span>
            <select value={format} onChange={e => { setFormat(e.target.value as Format); setError('') }}>
              <option value="single">One report</option>
              <option value="multiple">Several reports</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <label className="field check-paste">
            <span>Reports</span>
            <textarea rows={6} value={text} onChange={e => { setText(e.target.value); setError('') }}
              placeholder={format === 'json' ? 'Paste JSON or choose a file' : 'Paste the original text here'} aria-describedby="report-hint" />
          </label>
          <p id="report-hint" className="label">
            {format === 'single' && 'Choose Several reports to split your text at blank lines or a line of three or more dashes.'}
            {format === 'multiple' && 'Separate reports with a blank line or put --- on its own line.'}
            {format === 'json' && 'Use a Check export or JSON with a records list. Each record needs text. Source and URL are optional.'}
          </p>
          {format === 'single' && <SourceFields />}
          {error && <p role="alert">{error}</p>}
          <div className="check-case-actions">
            <button type="submit" className="btn btn-primary" disabled={reading}>Open case</button>
            {onCancel && <button type="button" className="link" onClick={onCancel}>Cancel</button>}
          </div>
        </form>
        <MediaIntake check={{ ...check, file }} onFiled={() => {}} />
      </section>
      <aside aria-label="Examples and files">
        <h2>Try an example</h2>
        <p>Follow a fictional report through the outlets that repeat it.</p>
        <label className="field">
          <span>Fictional case</span>
          <select value={sample.key} onChange={e => setSample(EXAMPLES.find(ex => ex.key === e.target.value)!)}>
            {EXAMPLES.map(ex => <option key={ex.key} value={ex.key}>{ex.title}</option>)}
          </select>
        </label>
        <div className="check-case-actions">
          <button type="button" className="btn" disabled={reading} onClick={() => onOpen({
            name: sample.title, entries: fileReports([], examples, 'fictional example').entries,
          })}>Use example</button>
          <a className="link" download="check-example.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(download)}>Download example JSON</a>
        </div>
        <section className="check-import">
          <h3 className="heading">Import JSON</h3>
          <label>
            <span className="label">Choose a case file up to 1 MB</span>
            <input type="file" accept=".json,application/json" disabled={reading} onChange={e => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void readFile(file)
            }} />
          </label>
          <p className="label" role="status">{reading ? 'Reading file…' : 'Cases stay in this browser. Export a copy from Open cases to use it elsewhere.'}</p>
        </section>
      </aside>
    </main>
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
      <button type="button" className="btn" aria-haspopup="dialog" onClick={() => {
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
