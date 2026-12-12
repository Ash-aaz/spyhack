import { useLayoutEffect, useRef, useState } from 'react'
import example from './case-example.json?raw'
import { caseByteLimit, parseCase, parseText, readCaseFile } from './caseImport'
import { nameError, nameLimit, newCase, type CaseBook, type ResponseCase } from './caseBook'
import { total } from './desk'
import { levelOf, titleOf } from './files'
import { capacity, channels, impacts, limits } from './records'
import './case-loader.css'

const sampleURL = 'data:application/json;charset=utf-8,' + encodeURIComponent(example)

export function CaseLoader({ book, done }: { book: CaseBook, done: () => void }) {
  const [name, setName] = useState(() => {
    let index = book.cases.length + 1
    while (nameError('Case ' + index, book.cases)) index++
    return 'Case ' + index
  })
  const [raw, setRaw] = useState('')
  const [format, setFormat] = useState('auto')
  const [reading, setReading] = useState(false)
  const [preview, setPreview] = useState<ResponseCase>()
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const editing = useRef(false)
  useLayoutEffect(() => {
    if (preview) heading.current?.focus()
    else if (editing.current) editor.current?.focus()
  }, [preview])

  async function choose(file: File) {
    setReading(true)
    setError('')
    setRaw('')
    try {
      setRaw(await readCaseFile(file))
      setFormat(/\.json$/i.test(file.name) ? 'json' : 'text')
    } catch (err) {
      if (picker.current) picker.current.value = ''
      setError(err instanceof Error ? err.message : 'Could not read this file.')
    } finally {
      setReading(false)
    }
  }

  if (preview) {
    const count = total(preview.desk.files)
    const files = preview.desk.files.length
    const first = preview.desk.files.find(file => file.id === preview.desk.selected)!
    return <div className="case-loader">
      <h3 ref={heading} tabIndex={-1}>
        <bdi>{preview.source.name}</bdi> · {count} {count === 1 ? 'report' : 'reports'} in {files} {files === 1 ? 'file' : 'files'}
      </h3>
      <p className="machine grouping">Review first · {first.id} · {levelOf(first)}<br /><bdi>{titleOf(first)}</bdi></p>
      <p>Opening a new case keeps the current case available under <strong>Open cases</strong>.</p>
      <p>This browser saves custom reports, decisions, drafts and approvals on this device. Anyone using this browser profile can see them.</p>
      <div className="submit">
        <button type="button" className="link" onClick={() => {
          editing.current = true
          setPreview(undefined)
        }}>Edit reports</button>
        <button type="button" className="btn primary" onClick={() => {
          book.add(preview)
          done()
        }}>Open case</button>
      </div>
    </div>
  }

  return <form className="case-loader" autoComplete="off" spellCheck={false} onSubmit={event => {
    event.preventDefault()
    if (reading) return
    const invalidName = nameError(name, book.cases)
    if (invalidName) return setError(invalidName)
    try {
      const when = Date.now()
      const json = format === 'json' || (format === 'auto' && ['[', '{'].includes(raw.trimStart()[0]))
      const reports = json ? parseCase(raw, new Date(when)) : parseText(raw, new Date(when))
      setError('')
      setPreview(newCase(name, reports, when))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check the report format.')
      editor.current?.focus()
    }
  }}>
    <p>Use fictional reports only. Custom cases are saved in this browser on this device.</p>
    <div className="fields">
      <label className="field">Case name
        <input maxLength={nameLimit} value={name} onChange={e => { setName(e.target.value); setError('') }} />
      </label>
      <label className="field">Format
        <select value={format} onChange={e => { setFormat(e.target.value); setError('') }}>
          <option value="auto">Detect text or JSON</option>
          <option value="text">Plain text</option>
          <option value="json">JSON</option>
        </select>
      </label>
    </div>
    <p>Separate reports with a blank line or a line of three dashes (---). Plain text starts with unknown staff action, sender and destination.</p>
    <label className="field">Paste reports or JSON
      <textarea ref={editor} rows={4} value={raw} disabled={reading} aria-invalid={!!error}
        aria-describedby={error ? 'case-error' : undefined}
        onPaste={event => {
          if (event.clipboardData.getData('text').length > caseByteLimit) {
            event.preventDefault()
            if (picker.current) picker.current.value = ''
            setRaw('')
            setError('Keep the input within 4 MiB.')
          }
        }}
        onChange={event => {
          if (picker.current?.value) {
            picker.current.value = ''
            setFormat('auto')
          }
          setRaw(event.currentTarget.value)
          setError('')
        }} />
    </label>
    <label className="field">Choose JSON or text file
      <input ref={picker} type="file" accept=".json,.txt,application/json,text/plain" disabled={reading} onChange={event => {
        const file = event.currentTarget.files?.[0]
        if (file) void choose(file)
      }} />
    </label>
    <div className="row">
      <a className="link" download="echo-response-example.json" href={sampleURL}>Download example JSON</a>
      <span className="label">1–{capacity} reports · UTF-8 · 4 MiB max</span>
    </div>
    <details>
      <summary className="link">JSON format</summary>
      <p>Use an array of objects with all seven fields. Give each report a unique integer <b>id</b> from 1 to 999.</p>
      <p>Choose <b>channel</b> from {channels.join(', ')} and <b>impact</b> from {Object.keys(impacts).join(', ')}.</p>
      <p>Use strings for <b>subject</b> ({limits.subject}), <b>sender</b> ({limits.sender}), <b>destination</b> ({limits.destination}) and <b>text</b> ({limits.text} characters max). Use "" for missing details. Report text is required.</p>
    </details>
    <div className="submit">
      <p role="alert" id="case-error">{error}</p>
      <button type="submit" className="btn primary" disabled={reading}>{reading ? 'Reading file…' : 'Review reports'}</button>
    </div>
  </form>
}
