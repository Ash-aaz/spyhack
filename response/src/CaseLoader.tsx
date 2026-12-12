import { useLayoutEffect, useRef, useState } from 'react'
import example from './case-example.json?raw'
import { caseByteLimit, isPdf, readCaseFile, readPdf, reviewImport } from './caseImport'
import { nameError, nameLimit, newCase, type CaseBook, type ResponseCase } from './caseBook'
import { total } from './desk'
import { levelOf } from './files'
import { capacity, channels, impacts, limits } from './records'
import './case-loader.css'

const sampleURL = 'data:application/json;charset=utf-8,' + encodeURIComponent(example)
type Preview = Omit<ReturnType<typeof reviewImport>, 'reports'> & { item: ResponseCase, json: boolean }

function downloadRemaining({ rest, json }: Preview) {
  const link = document.createElement('a')
  link.download = 'remaining-reports.' + (json ? 'json' : 'txt')
  link.href = URL.createObjectURL(new Blob([rest], { type: json ? 'application/json' : 'text/plain' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

type Props = { book: CaseBook, done: () => void, resume: () => void, started: boolean }

export function CaseLoader({ book, done, resume, started }: Props) {
  const [name, setName] = useState(() => {
    let index = book.cases.length + 1
    while (nameError('Case ' + index, book.cases)) index++
    return 'Case ' + index
  })
  const [raw, setRaw] = useState('')
  const [format, setFormat] = useState('auto')
  const [reading, setReading] = useState('')
  const [pdf, setPdf] = useState(false)
  const request = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => request.current?.abort(), [])
  const [preview, setPreview] = useState<Preview>()
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const settings = useRef<HTMLDetailsElement>(null)
  const editing = useRef(false)
  useLayoutEffect(() => {
    if (preview) heading.current?.focus()
    else if (editing.current) editor.current?.focus()
  }, [preview])

  async function choose(file: File) {
    if (request.current) return
    const ctl = new AbortController()
    request.current = ctl
    const timeout = window.setTimeout(() => ctl.abort(), 25_000)
    const readingPdf = isPdf(file)
    setReading(readingPdf ? 'Reading the PDF.' : 'Reading file…')
    setError('')
    try {
      const value = readingPdf ? await readPdf(file, ctl.signal) : await readCaseFile(file)
      if (ctl.signal.aborted) return
      setRaw(value)
      setPdf(readingPdf)
      setFormat(!readingPdf && /\.json$/i.test(file.name) ? 'json' : 'text')
    } catch (err) {
      setError(ctl.signal.aborted ? 'Reading took too long. Paste the report text instead.'
        : err instanceof Error ? err.message : 'Could not read this file.')
    } finally {
      window.clearTimeout(timeout)
      request.current = null
      if (picker.current) picker.current.value = ''
      setReading('')
    }
  }

  if (preview) {
    const { item, errors, invalid, extra } = preview
    const count = total(item.desk.files)
    const files = item.desk.files.length
    const first = item.desk.files.find(file => file.id === item.desk.selected)!
    return <div className="case-loader">
      <h1 ref={heading} tabIndex={-1}>Check your reports</h1>
      <p><strong><bdi>{item.source.name}</bdi></strong> · {count} {count === 1 ? 'report' : 'reports'} in {files} {files === 1 ? 'file' : 'files'}</p>
      <p className="machine grouping">Review {first.id} first. Suggested urgency is {levelOf(first).toLowerCase()}.</p>
      {invalid > 0 && <section>
        <h2>{invalid} {invalid === 1 ? 'report needs' : 'reports need'} a correction</h2>
        <p>Only the valid reports will open. Choose Edit reports to correct the others first.</p>
        <ul>{errors.map(error => <li key={error}>{error}</li>)}</ul>
        {invalid > errors.length && <p>Showing the first {errors.length} errors.</p>}
      </section>}
      {extra > 0 && <section>
        <h2>Only {capacity} reports fit in one case</h2>
        <p>{extra} more {extra === 1 ? 'report was' : 'reports were'} left out. Save them now to open in another case.</p>
        <button type="button" className="link" onClick={() => downloadRemaining(preview)}>Download remaining reports</button>
      </section>}
      <p className="label">This browser saves your reports, decisions and drafts. Anyone with this browser profile can read them. Other cases stay available in More.</p>
      <div className="cluster">
        <button type="button" className="btn primary" onClick={() => { book.add(item); done() }}>
          {invalid || extra ? 'Open ' + count + ' valid ' + (count === 1 ? 'report' : 'reports') : 'Open case'}
        </button>
        <button type="button" className="link" onClick={() => { editing.current = true; setPreview(undefined) }}>Edit reports</button>
      </div>
    </div>
  }

  return <form className="case-loader" autoComplete="off" spellCheck={false} onSubmit={event => {
    event.preventDefault()
    if (reading) return
    if (!raw.trim()) return resume()
    const invalidName = nameError(name, book.cases)
    if (invalidName) {
      if (settings.current) settings.current.open = true
      return setError(invalidName)
    }
    try {
      const when = Date.now()
      const json = format === 'json' || (format === 'auto' && ['[', '{'].includes(raw.trimStart()[0]))
      const { reports, ...review } = reviewImport(raw, json, new Date(when))
      if (!reports.length) throw new Error(review.errors.join(' '))
      setError('')
      setPreview({ item: newCase(name, reports, when), json, ...review })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check the report format.')
      editor.current?.focus()
    }
  }}>
    <div>
      <h1>Add staff reports</h1>
      <p>Find out who needs help first and draft a warning for staff.</p>
    </div>
    <div className="entry">
      <textarea ref={editor} rows={5} value={raw} disabled={!!reading} aria-invalid={!!error}
        placeholder="Paste one fictional report per paragraph…" aria-label="Paste reports or JSON" aria-describedby={error ? 'case-error' : undefined}
        onPaste={event => {
          if (event.clipboardData.getData('text').length > caseByteLimit) {
            event.preventDefault()
            setError('Keep the input within 4 MiB.')
          }
        }}
        onChange={event => { setRaw(event.currentTarget.value); setPdf(false); setError('') }} />
      <div className="row">
        <input hidden ref={picker} type="file" aria-label="Choose JSON, text or PDF file" accept=".json,.txt,.pdf,application/json,text/plain,application/pdf" disabled={!!reading} onChange={event => {
          const file = event.currentTarget.files?.[0]
          if (file) void choose(file)
        }} />
        <button type="button" className="link upload" disabled={!!reading} onClick={() => picker.current?.click()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6" />
          </svg>
          Choose file
        </button>
        <span className="label">TXT or JSON · 4 MiB &nbsp; PDF · 3 MiB</span>
      </div>
    </div>
    <p className="label pdf-note" role="status">{reading || (pdf
      ? 'Check the paragraph breaks before you open the case. Each paragraph becomes a report.'
      : 'Our server reads PDFs without keeping them. Scans need a text layer.')}</p>
    <details ref={settings}>
      <summary>Case name and format</summary>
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
      <p>Use a blank line or a line of three dashes (---) between plain text reports. Plain text has no sender, destination or recorded staff action.</p>
      <p>For JSON, use an array of objects with all seven fields. Give each report a unique integer <b>id</b> from 1 to 999. Each case holds {capacity} reports.</p>
      <p>Choose <b>channel</b> from {channels.join(', ')} and <b>impact</b> from {Object.keys(impacts).join(', ')}.</p>
      <p>Use strings for <b>subject</b> ({limits.subject}), <b>sender</b> ({limits.sender}), <b>destination</b> ({limits.destination}) and <b>text</b> ({limits.text} characters max). Use "" for missing details. Report text is required.</p>
      <a className="link" download="echo-response-example.json" href={sampleURL}>Download example JSON</a>
    </details>
    {error && <p role="alert" id="case-error">{error}</p>}
    <div className="add-actions">
      <button type="submit" className="btn primary" disabled={!!reading}>
        {raw.trim() || reading ? 'Review reports' : started ? 'Continue review' : 'Try the example'}
      </button>
      <span className="label">{!raw.trim() && !started ? 'Explore 40 fictional reports. No file needed.' : 'Leave out personal details. Cases stay in this browser.'}</span>
    </div>
  </form>
}
