import { useEffect, useRef, useState } from 'react'
import { readPdf, isPdf } from '../case/pdf'
import { isScreenshot, readScreenshot } from '../case/screenshot'
import { exampleCase, MAX_CASE_BYTES, parseCase, parseCSV, parseRecords, serializeCase, type CustomInput } from '../case/custom'
import type { CaseFile, ItemType, Reliability } from '../engine/types'
import { CaseError, CaseModal, ClaimFields, Decision, type Claims } from './EditClaims'

type Props = {
  onLoad: (file: CaseFile, name: string, askGemini: boolean) => void
  onClose: () => void
  onImportBackup?: (text: string) => void
}
type Report = CustomInput['records'][number]
const MAX_BACKUP_BYTES = 2 * 1024 * 1024
const example = JSON.parse(exampleCase) as CustomInput
const columns = ['source', 'text', 'type', 'url', 'handle', 'time'] as const
const csvExample = [columns.join(','), ...example.records.map(row =>
  columns.map(key => '"' + (row[key] ?? '').replaceAll('"', '""') + '"').join(','))].join('\r\n')

export function CaseDialog({ onLoad, onClose, onImportBackup }: Props) {
  const [name, setName] = useState('')
  const [question, setQuestion] = useState('')
  const [claims, setClaims] = useState<Claims>([])
  const [askGemini, setAskGemini] = useState(false)
  const online = location.protocol !== 'file:'
  // Structured imports keep every original line, including blank lines inside one report.
  const [reports, setReports] = useState<string | Report[]>('')
  const [index, setIndex] = useState(0)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')
  const reading = !!progress
  const upload = useRef<AbortController | null>(null)
  const reportBox = useRef<HTMLTextAreaElement>(null)
  useEffect(() => () => upload.current?.abort(), [])
  const importer = useRef<HTMLDetailsElement>(null)
  const claimPanel = useRef<HTMLDetailsElement>(null)
  const metadata = useRef<HTMLDetailsElement>(null)
  const record = typeof reports === 'string' ? undefined : reports[index]

  function replace(input: CustomInput | string, suggestedName: string) {
    setName(current => current.trim() || suggestedName.slice(0, 80))
    if (typeof input === 'string') {
      setReports(input)
      if (metadata.current) metadata.current.open = false
      requestAnimationFrame(() => reportBox.current?.focus())
    } else {
      if (input.question !== undefined) setQuestion(input.question)
      if (input.claims !== undefined) setClaims(input.claims)
      setReports(input.records)
    }
    setAskGemini(false)
    setIndex(0)
    setError('')
    if (importer.current) importer.current.open = false
  }

  /** Add one record to whatever is already in the form, so several screenshots can be filed in turn. */
  function addRecord(rec: Report) {
    let current: Report[] = []
    if (typeof reports !== 'string') current = reports
    else if (reports.trim()) {
      try {
        current = parseRecords(reports)
      } catch {
        current = [{ text: reports.trim() }]
      }
    }
    setReports([...current, rec])
    setIndex(current.length)
    setName(n => n.trim() || 'Screenshots')
    setError('')
    if (importer.current) importer.current.open = false
    if (metadata.current) metadata.current.open = true
  }

  async function readFile(file: File) {
    if (isScreenshot(file)) {
      if (!online) return setError('Reading a screenshot needs the online desk. Paste the text of the post instead.')
      upload.current?.abort()
      const controller = new AbortController()
      upload.current = controller
      setProgress('Reading the screenshot.')
      setError('')
      try {
        const rec = await readScreenshot(file, controller.signal)
        if (!controller.signal.aborted) addRecord(rec)
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not read the screenshot. Paste the text of the post instead.')
      } finally {
        if (upload.current === controller) {
          upload.current = null
          setProgress('')
        }
      }
      return
    }
    const pdf = isPdf(file)
    if (pdf && !online) return setError('PDF import needs the online desk. Paste the report text instead.')
    upload.current?.abort()
    const controller = new AbortController()
    upload.current = controller
    setProgress(pdf ? 'Reading the PDF.' : 'Reading file…')
    setError('')
    try {
      if (pdf) {
        const text = await readPdf(file, controller.signal)
        if (!controller.signal.aborted) replace(text, file.name.replace(/\.pdf$/i, ''))
        return
      }
      const csv = /\.csv$/i.test(file.name) || file.type === 'text/csv'
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Choose a file no larger than 2 MB.')
      const text = await file.text()
      if (controller.signal.aborted) return
      const title = file.name.replace(/\.(csv|json)$/i, '')
      if (csv) return replace({ records: parseCSV(text) }, title)
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        throw new Error('Choose a valid JSON or CSV file. Check the example files for the expected layout.')
      }
      if (data && typeof data === 'object' && 'format' in data && data.format === 'echo-registry-v1') {
        if (!onImportBackup) throw new Error('This desk cannot open Registry backups.')
        return onImportBackup(text)
      }
      replace(serializeCase(parseCase(text)), title)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not read the file. Try another file or paste the report text.')
    } finally {
      if (upload.current === controller) {
        upload.current = null
        setProgress('')
      }
    }
  }

  function split() {
    if (typeof reports !== 'string') return
    try {
      setReports(parseRecords(reports))
      setIndex(0)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check the reports and try again.')
    }
  }

  function changeRecord(patch: Partial<Report>) {
    if (typeof reports !== 'string') setReports(reports.map((r, n) => n === index ? { ...r, ...patch } : r))
  }

  function open() {
    if (reading) return
    if (typeof reports === 'string' && !reports.trim()) return setError('Type or paste a report, choose a file or use the example.')
    let file: CaseFile
    try {
      const records = typeof reports === 'string' ? parseRecords(reports) : reports
      const entries = claims.map(c => ({ name: c.name, terms: c.terms.map(t => t.trim()).filter(Boolean) }))
      file = parseCase(JSON.stringify({ question, claims: entries, records }))
    } catch (err) {
      if (err instanceof Error) {
        if ('recordIndex' in err && typeof err.recordIndex === 'number' && typeof reports !== 'string') {
          setIndex(err.recordIndex)
          if (metadata.current) metadata.current.open = true
        } else if (/claim/i.test(err.message) && claimPanel.current) claimPanel.current.open = true
        return setError(err.message)
      }
      return setError('Check the reports and try again.')
    }
    onLoad(file, name.trim() || 'Untitled case', online && askGemini)
  }

  return (
    <CaseModal title="New case" onClose={onClose}>
      <form autoComplete="off" onSubmit={event => { event.preventDefault(); open() }} onInput={() => setError('')}>
        <div className="case-intro">
          <label className="field"><span>Case name</span>
            <input maxLength={80} placeholder="Untitled case" value={name} onChange={e => setName(e.target.value)} />
          </label>
          <button className="btn" disabled={reading} type="button" onClick={() => replace(example, 'Hallowmere Library')}>Use example</button>
        </div>
        <Decision value={question} onChange={setQuestion} />
        {typeof reports === 'string' ? <>
          <label className="field"><span>Reports</span>
            <textarea ref={reportBox} rows={5} readOnly={reading} spellCheck={false} aria-describedby="report-help" value={reports}
              placeholder="Type or paste your first report here." onChange={e => setReports(e.target.value)} />
          </label>
          <p className="label" id="report-help">Separate reports with a blank line or three dashes (---) on a line of their own.</p>
        </> : <>
          <div className="case-tools">
            <label className="field"><span>Record {index + 1} of {reports.length}</span>
              <select value={index} onChange={e => setIndex(Number(e.target.value))}>
                {reports.map((r, n) => <option key={n} value={n}>{n + 1}. {r.source || r.text.slice(0, 42) || 'New report'}</option>)}
              </select>
            </label>
            {reports.length < 60 && <button type="button" className="btn" onClick={() => {
              setIndex(reports.length)
              setReports([...reports, { text: '' }])
            }}>Add report</button>}
            {reports.length > 1 && <button type="button" className="link" onClick={() => {
              setReports(reports.filter((_, n) => n !== index))
              setIndex(Math.max(0, index - 1))
              setError('')
            }}>Remove report</button>}
          </div>
          <label className="field"><span>Report text</span>
            <textarea rows={3} readOnly={reading} spellCheck={false} value={record?.text ?? ''} onChange={e => changeRecord({ text: e.target.value })} />
          </label>
        </>}
        {online && <div className="case-consent">
          <label>
            <input type="checkbox" checked={askGemini} aria-describedby="case-sharing"
              onChange={e => setAskGemini(e.target.checked)} />
            Ask Gemini for suggestions
          </label>
          <p id="case-sharing" className="label">This sends record text, IDs and sources to Google’s Gemini via our server. Leave unticked for local rules.</p>
        </div>}
        <div className="case-options">
          <details ref={importer}>
            <summary>{online ? 'Import a file or a screenshot' : 'Import JSON or CSV'}</summary>
            {online && <p id="pdf-notice" className="label">Choose a PDF up to 3 MB with selectable text. Our server extracts the text without keeping the file. Review the text before opening the case.</p>}
            {online && <p id="shot-notice" className="label">A screenshot of a post (PNG, JPEG or WebP, up to 3 MB) is sent through our server to Google’s Gemini, which reads the words in it. It is added as one record, so you can add several in turn. Check the words before opening the case.</p>}
            <label>{online ? 'Choose a JSON, CSV or PDF file, or a screenshot' : 'Choose a JSON or CSV file'}
              <input type="file" aria-describedby={online ? 'pdf-notice' : undefined}
                accept={online ? '.json,.csv,.pdf,.png,.jpg,.jpeg,.webp,application/json,text/csv,application/pdf,image/png,image/jpeg,image/webp' : '.json,.csv,application/json,text/csv'}
                disabled={reading} onChange={event => {
                  const file = event.target.files?.[0]
                  if (file) void readFile(file)
                  event.target.value = ''
                }} />
            </label>
            <p className="label">Up to {MAX_CASE_BYTES / 1024} KB of case data. CSV needs a text column. Registry backups can be up to 2 MB.</p>
            <div className="case-tools">
              <a className="link" href={'data:application/json;charset=utf-8,' + encodeURIComponent(exampleCase)} download="registry-example.json">Download JSON example</a>
              <a className="link" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvExample)} download="registry-example.csv">Download CSV example</a>
            </div>
          </details>
          <details ref={claimPanel}>
            <summary>Claims{claims.length ? ' (' + claims.length + ')' : ''}</summary>
            <ClaimFields claims={claims} onChange={value => { setClaims(value); setError('') }} />
          </details>
          <details ref={metadata} onToggle={e => {
            if (e.currentTarget.open && typeof reports === 'string' && reports.trim()) split()
          }}>
            <summary>Record details</summary>
            {record ? <RecordFields record={record} onChange={changeRecord} /> :
              <p>Enter your reports above, then <button className="link" type="button" onClick={split}>edit reports separately</button>.</p>}
          </details>
        </div>
        {reading && <p role="status">{progress}</p>}
        <CaseError message={error} />
        <footer>
          <p className="label">Use fictional or public material only. English rules check wording and citations. Registry cannot verify reports against outside sources.</p>
          <button type="submit" className="btn btn-primary" disabled={reading}>Open case</button>
        </footer>
      </form>
    </CaseModal>
  )
}

function RecordFields({ record, onChange }: { record: Report; onChange: (patch: Partial<Report>) => void }) {
  return (
    <div className="case-fields">
      <label className="field"><span>Source name</span>
        <input maxLength={100} value={record.source ?? ''} onChange={e => onChange({ source: e.target.value })} />
      </label>
      <label className="field"><span>Record type</span>
        <select value={record.type ?? 'unknown'} onChange={e => onChange({ type: e.target.value as ItemType })}>
          <option value="unknown">Unknown</option><option value="article">Article</option>
          <option value="social">Social post</option><option value="email">Email</option>
          <option value="internal">Internal report</option><option value="statement">Official statement</option>
        </select>
      </label>
      <label className="field"><span>Web address</span>
        <input maxLength={2048} value={record.url ?? ''} onChange={e => onChange({ url: e.target.value })} />
      </label>
      <label className="field"><span>Account handle</span>
        <input maxLength={64} value={record.handle ?? ''} onChange={e => onChange({ handle: e.target.value })} />
      </label>
      <label className="field"><span>Time including zone</span>
        <input maxLength={40} placeholder="2026-12-12T09:00:00Z" value={record.time ?? ''} onChange={e => onChange({ time: e.target.value })} />
      </label>
      <label className="field"><span>Reliability</span>
        <select value={record.reliability ?? 'unknown'} onChange={e => onChange({ reliability: e.target.value as Reliability })}>
          <option value="unknown">Unknown</option>
          {['A', 'B', 'C', 'D', 'E', 'F'].map(level => <option key={level}>{level}</option>)}
        </select>
      </label>
    </div>
  )
}
