import { useCallback, useMemo, useRef, useState, type MouseEvent } from 'react'
import { changeTutorial, inTutorial } from '../../tutorial/navigation'
import { ResponseDemo } from './ResponseDemo'
import '../../tutorial/guide.css'
import { total, type Action, type Decision } from './desk'
import { Evidence, ReportSheet } from './Evidence'
import { requestsEncore } from './encore'
import { EncoreDialog } from './EncoreDialog'
import { useCaseBook } from './caseBook'
import { OpenCases } from './OpenCases'
import { alternatives, orderFiles } from './files'
import { DecisionForm, Dialog, EditForm, Intake } from './Forms'
import { Findings, Queue } from './panels'
import { capacity } from './records'
import { Warning } from './WarningSheet'
import { CaseLoader } from './CaseLoader'

const views = ['Evidence', 'Report', 'Staff warning'] as const
type View = typeof views[number]
type Modal = Decision | { kind: 'add' | 'edit' | 'help' | 'reset' | 'load' | 'cases' }
  | { kind: 'leave', href: string }
const titles = {
  add: 'Add a staff report', split: 'Split a report', merge: 'Merge files', edit: 'Edit warning',
  help: 'How the desk works', reset: 'Reset exercise', rank: 'Change urgency', leave: 'Leave Response?',
  load: 'New case', cases: 'Open cases',
}

const desks = [
  ['ECHO', '../'], ['Response', '../response/'], ['Registry', '../registry/'], ['Check', '../check/'],
] as const

function DeskNav({ confirmLeave }: { confirmLeave?: (href: string) => void }) {
  if (!/\/response\/(?:index\.html)?$/.test(window.location.pathname)) {
    return <span className="standalone stamp">ECHO Response</span>
  }
  const present = import.meta.env.VITE_DESKS?.split(',')
  function follow(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!confirmLeave || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    confirmLeave(href)
  }
  return (
    <nav aria-label="Desks" className="desk-nav">
      {desks.map(([name, href]) => name === 'Response'
        ? <span key={name} className="btn primary" aria-current="page">{name}</span>
        : name !== 'ECHO' && present && !present.includes(name.toLowerCase())
          ? <span key={name} className="btn" aria-disabled="true" title="Not included in this build">{name}</span>
          : <a key={name} className="btn" href={href} onClick={e => follow(e, href)}>{name}</a>)}
    </nav>
  )
}

function Guide() {
  return (
    <div className="guide">
      <h3>Decide who needs a warning first</h3>
      <p>Start with the 40 fictional staff reports or load a custom case. Each file is a possible campaign. Open a report to read the original, then challenge the grouping or review a staff warning.</p>
      <h3>Read the marks</h3>
      <p className="typed">Ink records what staff reported.</p>
      <p className="machine grouping">Dashed violet marks show rules and draft wording. No language model runs here.</p>
      <p className="pencil">Blue pencil records your decisions under exercise initials AJ.</p>
      <h3>Test a suggestion</h3>
      <p>Reports need two matching fields against every member of one file. The desk compares sender, destination host and wording. Wording uses the subject or the first 40 terms of the text if no subject is given.</p>
      <p>A shared service can join unrelated reports. Missing details can keep related reports apart. Split a report or merge two files with a reason.</p>
      <h3>Separate urgency from volume</h3>
      <p>Reported disclosure or payment suggests Immediate. Opening a file or link, or a sensitive phrase, suggests Priority. Other reports start at Routine. A match may be wrong. Absence of a cue does not establish safety.</p>
      <h3>Keep it local</h3>
      <p>Use fictional data only. No lookup, sending or blocking. The latest 50 changes can be undone. Reloading resets the example. The tutorial never changes your cases.</p>
      <h3>Where are my cases saved?</h3>
      <p>Custom cases stay in this browser on this device. Others using this browser profile can see them. Open cases shows the save status. Closing a case removes its saved data. Clearing site data also removes it. Export reports before leaving if storage is unavailable.</p>
    </div>
  )
}

export default function App() {
  const [demo, setDemo] = useState(inTutorial)
  function tutorial(show: boolean) {
    changeTutorial(show)
    setDemo(show)
  }
  const [resetCount, setResetCount] = useState(0)
  const book = useCaseBook()
  const { desk, current } = book
  const unsaved = book.practice.log.length || book.cases.some(item => !item.saved)
  const [view, setView] = useState<View>('Evidence')
  const [record, setRecord] = useState('')
  const [modal, setModal] = useState<Modal>()
  const [encore, setEncore] = useState(false)
  const closeEncore = useCallback(() => setEncore(false), [])
  const [notice, setNotice] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const orders = useMemo(() => orderFiles(desk.files), [desk.files])
  const selected = orders.urgency.find(row => row.file.id === desk.selected)!
  const { file, reason } = selected
  const report = file.reports.find(r => r.id === record) ?? reason.report
  const links = useMemo(() => alternatives(file, desk.files), [file, desk.files])

  function show(next: View, id = '') {
    setView(next)
    setRecord(id)
    if (panel.current) panel.current.scrollTop = 0
  }
  function choose(id: string) {
    book.dispatch({ kind: 'select', id })
    show('Evidence')
  }
  function commit(action: Action) {
    const next = book.dispatch(action)
    setModal(undefined)
    if (next === desk) return
    if (!current && action.kind === 'add' && requestsEncore(action.input)) setEncore(true)
    setNotice(next.log.at(-1)?.text || '')
    if (action.kind === 'add' || action.kind === 'merge' || action.kind === 'split') show('Evidence')
    if (action.kind === 'undo') show(view === 'Staff warning' ? view : 'Evidence')
    if (action.kind === 'approve' || action.kind === 'edit') show('Staff warning')
  }
  function changeCase() {
    setResetCount(count => count + 1)
    setEncore(false)
    setModal(undefined)
    show('Evidence')
    setNotice('Case opened. Review the report queue.')
  }
  const inspect = (id: string) => show('Report', id)
  const split = (reportId: string) => setModal({ kind: 'split', reportId })

  return (
    <>
    {demo && (
      <main className="guide-page">
        <header className="guide-bar">
          {import.meta.env.VITE_DESKS ? <a href="../" aria-label="ECHO home">ECHO</a> : <strong>ECHO</strong>}
          <span>Guided demo / Fictional data</span>
          <button type="button" onClick={() => tutorial(false)}>Exit demo</button>
        </header>
        <ResponseDemo onExit={() => tutorial(false)} />
      </main>
    )}
    <div hidden={demo} className="shell">
      <div className="banner stamp case-banner">Fictional exercise / {current
        ? <>Custom case / <bdi>{current.source.name}</bdi> / {current.saved ? 'Saved on this device' : 'Changes only in this tab'}</>
        : 'Example case'}</div>
      <header className="masthead">
        <DeskNav confirmLeave={unsaved ? href => setModal({ kind: 'leave', href }) : undefined} />
        <h1>Prioritise staff reports</h1>
        <div className="cluster">
          <button type="button" className="guide-entry" onClick={() => tutorial(true)}>Tutorial</button>
          <button className="link" onClick={() => setModal({ kind: 'help' })}>How it works</button>
          <button className="link" onClick={() => setModal({ kind: 'cases' })}>Open cases ({book.cases.length + 1})</button>
          <button className="btn" onClick={() => setModal({ kind: 'load' })}>New case</button>
          {!current && <button className="btn" onClick={() => setModal({ kind: 'reset' })}>Reset</button>}
          <button className="btn primary" onClick={() => setModal({ kind: 'add' })}>Add report</button>
        </div>
      </header>
      <main>
        <Queue key={resetCount} orders={orders} desk={desk} choose={choose} />
        <section className="folder" aria-label="Selected file">
          <nav className="tabs" aria-label="File views">
            {views.map(tab => <button key={tab} aria-pressed={tab === view} onClick={() => show(tab, record)}>{tab}</button>)}
          </nav>
          <div className="paper panel scroll" key={resetCount + file.id + view} ref={panel}>
            {view === 'Evidence' && <Evidence file={file} links={links} inspect={inspect} split={split}
              merge={fileId => setModal({ kind: 'merge', fileId })} review={() => show('Staff warning')} />}
            {view === 'Report' && <ReportSheet file={file} report={report} inspect={inspect} split={split} />}
            {view === 'Staff warning' && <Warning key={file.id + desk.log.length} file={file} inspect={inspect}
              edit={() => setModal({ kind: 'edit' })} approve={() => commit({ kind: 'approve' })} />}
          </div>
        </section>
        <Findings selected={selected} orders={orders} choose={choose} desk={desk} inspect={inspect}
          adjust={() => setModal({ kind: 'rank', level: file.override?.level })} undo={() => commit({ kind: 'undo' })} />
      </main>
      <div className="banner stamp">Fictional exercise</div>
      <div className="sr-only" role="status">{notice}</div>
      {!current && encore && <EncoreDialog close={closeEncore} />}
      {modal && <Dialog title={titles[modal.kind]} close={() => setModal(undefined)}>
        {modal.kind === 'add' && <Intake files={desk.files} full={total(desk.files) >= capacity} commit={commit} />}
        {modal.kind === 'edit' && <EditForm file={file} commit={commit} />}
        {modal.kind === 'help' && <Guide />}
        {modal.kind === 'load' && <CaseLoader book={book} done={changeCase} />}
        {modal.kind === 'cases' && <OpenCases book={book} done={changeCase} create={() => setModal({ kind: 'load' })} />}
        {modal.kind === 'leave' && <>
          <p>This tab has local changes. Leaving will clear practice changes and any custom changes marked as only in this tab.</p>
          <a className="btn primary" href={modal.href}>Leave Response</a>
        </>}
        {modal.kind === 'reset' && <>
          <p>Restore the 40 exercise reports and clear practice changes, drafts and log entries? Custom cases stay open.</p>
          <button className="btn primary" onClick={() => { book.reset(); changeCase() }}>Reset exercise</button>
        </>}
        {(modal.kind === 'merge' || modal.kind === 'split' || modal.kind === 'rank')
          && <DecisionForm file={file} links={links} mode={modal} commit={commit} />}
      </Dialog>}
    </div>
    </>
  )
}
