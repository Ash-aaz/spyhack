import { useState } from 'react'
import { exampleName, nameError, nameLimit, newCase, reportsJSON, type CaseBook, type ResponseCase } from './caseBook'
import { total, type Desk } from './desk'
import { parseCase } from './caseImport'

function counts(desk: Desk) {
  const reports = total(desk.files)
  const files = desk.files.length
  return reports + (reports === 1 ? ' report' : ' reports') + ' · ' + files + (files === 1 ? ' file' : ' files')
}

function exportReports(item: ResponseCase) {
  const raw = reportsJSON(item.desk.files.flatMap(file => file.reports))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  link.download = 'echo-response-reports.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

type Mode = { kind: 'rename' | 'close' | 'duplicate', item: ResponseCase }

export function OpenCases({ book, done, create }: { book: CaseBook, done: () => void, create: () => void }) {
  const [mode, setMode] = useState<Mode>()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function switchTo(id: string) {
    book.open(id)
    done()
  }
  function edit(kind: Mode['kind'], item: ResponseCase) {
    setName(kind === 'duplicate' ? item.source.name.slice(0, nameLimit - 5) + ' copy' : item.source.name)
    setError('')
    setMode({ kind, item })
  }
  function save({ kind, item }: Mode) {
    if (kind === 'close') {
      const message = book.close(item)
      if (message) return setError(message)
      if (book.current === item) done()
    } else {
      const message = nameError(name, book.cases, kind === 'rename' ? item.id : undefined)
      if (message) return setError(message)
      if (kind === 'rename') book.rename(item, name)
      else {
        try {
          const reports = parseCase(reportsJSON(item.desk.files.flatMap(file => file.reports)))
          book.add(newCase(name, reports))
          done()
        } catch {
          return setError('These reports cannot be duplicated. Export the JSON and check the fields.')
        }
      }
    }
    setMode(undefined)
  }

  if (mode) return <form className="open-cases" onSubmit={event => { event.preventDefault(); save(mode) }}>
    {mode.kind === 'close' ? <>
      <h3>Close <bdi>{mode.item.source.name}</bdi>?</h3>
      <p>This removes the saved reports, drafts, approvals and decisions from this browser. You cannot undo this.</p>
      <button type="button" className="link" onClick={() => exportReports(mode.item)}>Export reports first</button>
    </> : <>
      <label className="field">Case name
        <input value={name} maxLength={nameLimit} onChange={event => { setName(event.target.value); setError('') }} />
      </label>
      {mode.kind === 'duplicate' && <p>The copy starts with the same reports and a fresh review. Decisions and approvals stay in the original.</p>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="row">
      <button type="button" className="link" onClick={() => setMode(undefined)}>Back</button>
      <button className="btn primary">{mode.kind === 'close' ? 'Close case' : mode.kind === 'duplicate' ? 'Create copy' : 'Save name'}</button>
    </div>
  </form>

  return <div className="open-cases">
    <button type="button" className="btn primary" onClick={create}>New case</button>
    {book.warning && <p role="alert">{book.warning}</p>}
    <section aria-label={exampleName}>
      <h3>{exampleName}</h3>
      <p>{counts(book.practice)} · Practice in this tab</p>
      {!book.current ? <strong>Current case</strong>
        : <button className="link" onClick={() => switchTo('')}>Return to example</button>}
    </section>
    {book.cases.map(item => <section key={item.id} aria-label={item.source.name}>
      <h3><bdi>{item.source.name}</bdi></h3>
      <p>{counts(item.desk)} · {item.saved ? 'Saved on this device' : 'Changes only in this tab'}</p>
      <div className="cluster">
        {item === book.current ? <strong>Current case</strong>
          : <button className="link" onClick={() => switchTo(item.id)}>Switch to case</button>}
        <button className="link" onClick={() => edit('rename', item)}>Rename</button>
        <button className="link" onClick={() => edit('duplicate', item)}>Duplicate</button>
        <button className="link" onClick={() => exportReports(item)}>Export reports</button>
        <button className="link" onClick={() => edit('close', item)}>Close</button>
      </div>
    </section>)}
    <p>Only this browser stores custom cases. The JSON export contains the current reports. It omits decisions, drafts and approvals.</p>
  </div>
}
