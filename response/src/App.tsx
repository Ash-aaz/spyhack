import { closeInstructions, guideKey } from '../../tutorial/instructions'
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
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
import { Guide, SideGuide, Threats } from './Guide'
import { ModelReview } from './ModelReview'
import type { Suggestions } from './model'
import { AnalystLog, Findings, Queue } from './panels'
import { capacity } from './records'
import { Warning } from './WarningSheet'
import { CaseLoader } from './CaseLoader'

const views = ['Evidence', 'Report', 'Staff warning', 'AI review'] as const
type View = typeof views[number] | 'Add' | 'Read'
type Modal = Decision | { kind: 'add' | 'edit' | 'help' | 'reset' | 'log' | 'cases' | 'threats' }
  | { kind: 'leave', href: string }
const titles = {
  add: 'Add a staff report', split: 'Split a report', merge: 'Merge files', edit: 'Edit warning',
  help: 'How the desk works', reset: 'Reset exercise', rank: 'Change urgency', leave: 'Leave Response?',
  log: 'Analyst log', cases: 'Open cases',
  threats: 'Threats and defences',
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
        ? <span key={name} aria-current="page">{name}</span>
        : name !== 'ECHO' && present && !present.includes(name.toLowerCase())
          ? <span key={name} aria-disabled="true" title="Not included in this build">{name}</span>
          : <a key={name} href={href} onClick={e => follow(e, href)}>{name}</a>)}
    </nav>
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
  const [view, setView] = useState<View>(current ? 'Read' : 'Add')
  const [started, setStarted] = useState(!!current)
  const [record, setRecord] = useState('')
  const [modal, setModal] = useState<Modal>()
  const [encore, setEncore] = useState(false)
  const closeEncore = useCallback(() => setEncore(false), [])
  const [notice, setNotice] = useState('')
  const more = useRef<HTMLDetailsElement>(null)
  const main = useRef<HTMLElement>(null)
  const tabs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({})
  const [focus, setFocus] = useState(0)
  const reviews = useRef(new Map<string, Suggestions>())
  const reviewKey = desk.selected + '/' + desk.files.map(f => f.reports.map(r => r.id).join(',')).join('|')
  const orders = useMemo(() => orderFiles(desk.files), [desk.files])
  const selected = orders.urgency.find(row => row.file.id === desk.selected)!
  const { file, reason } = selected
  const report = file.reports.find(r => r.id === record) ?? reason.report
  const expanded = view === 'Evidence' || view === 'Report' || view === 'AI review'
  const step = view === 'Add' ? 'Add' : view === 'Staff warning' ? 'Decide' : 'Read'
  const links = useMemo(() => expanded ? alternatives(file, desk.files) : [], [expanded, file, desk.files])

  useLayoutEffect(() => {
    if (!focus || demo || encore) return
    const active = expanded ? tabs.current[view] : main.current
    active?.focus({ preventScroll: true })
    if (expanded) active?.scrollIntoView({ block: 'nearest' })
    else window.scrollTo(0, 0)
  }, [focus, view, demo, expanded, encore])

  function show(next: View, id = '') {
    if (next !== 'Add') setStarted(true)
    setView(next)
    setRecord(id)
    setFocus(n => n + 1)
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
    if (action.kind === 'undo') show(expanded ? 'Evidence' : view)
    if (action.kind === 'approve' || action.kind === 'edit' || action.kind === 'adopt') show('Staff warning')
    if (action.kind === 'rank' && view === 'AI review') show('Evidence')
  }
  function changeCase() {
    reviews.current.clear()
    setResetCount(count => count + 1)
    setEncore(false)
    setModal(undefined)
    show('Read')
    setNotice('Case opened. Review the first report.')
  }
  const inspect = (id: string) => show('Report', id)
  const split = (reportId: string) => setModal({ kind: 'split', reportId })
  const adjust = () => setModal({ kind: 'rank', level: file.override?.level })
  const undo = () => commit({ kind: 'undo' })
  const warn = () => show('Staff warning')
  function closeMenu() {
    if (more.current?.open) {
      more.current.open = false
      more.current.querySelector('summary')?.focus()
    }
  }
  const recommended = orders.urgency[0].file === file
  const subject = reason.report.subject
  const why = reason.report.impact === 'shared' ? 'A member of staff reported sharing sensitive details'
    : reason.report.impact === 'paid' ? 'A member of staff reported sending money'
    : reason.report.impact === 'opened' ? 'A member of staff reported opening a link or file'
    : reason.level === 'Priority' ? 'The report mentions a sensitive request'
    : 'No clear sign of urgency was found'

  return (
    <>
    {demo && (
      <main className="guide-page">
        <header className="guide-bar">
          {import.meta.env.VITE_DESKS ? <a href="../" aria-label="ECHO home">ECHO</a> : <strong>ECHO</strong>}
          <span>Guided demo / Fictional data</span>
          <button type="button" onClick={() => tutorial(false)}>Exit demo</button>
        </header>
        <ResponseDemo onExit={() => { tutorial(false); show('Evidence') }} />
      </main>
    )}
    <div hidden={demo} className="shell">
      <header>
        <div className="banner">Fictional exercise</div>
        <div className="masthead">
          <DeskNav confirmLeave={unsaved ? href => setModal({ kind: 'leave', href }) : undefined} />
          <details className="desk-help" onKeyDown={guideKey}>
            <summary>Instructions</summary>
            <aside aria-label="Response instructions">
              <div className="help-heading">
                <h2>Response guide</h2>
                <button type="button" onClick={closeInstructions} aria-label="Close instructions">Close</button>
              </div>
              <ol>
                <li><strong>1. Add reports</strong>Choose <strong>Try the example</strong> or paste one message per paragraph. For a file, choose <strong>Review reports</strong> and check the count before opening it.</li>
                <li><strong>2. Read the evidence</strong>Choose Show the evidence. Compare <strong>Review first</strong> with <strong>Most reported</strong>. Open a report number to see what the person did.</li>
                <li><strong>3. Decide what to send</strong>Check the cited reports in the staff warning. Edit the wording, then approve locally to copy it. You decide who receives it.</li>
              </ol>
              <p className="help-note">Related reports can end up in different files. Check possible links before deciding. You can split or merge files and undo either decision.</p>
              <button type="button" className="help-link" onClick={() => tutorial(true)}>Start tutorial</button>
            </aside>
          </details>
          <details className="more" ref={more} onKeyDown={e => { if (e.key === 'Escape') closeMenu() }}
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false }}>
            <summary>More</summary>
            <div className="menu-items" onClick={closeMenu}>
              <button onClick={() => show('Add')}>New case</button>
              <button onClick={() => setModal({ kind: 'cases' })}>Open cases ({book.cases.length + 1})</button>
              <button onClick={() => setModal({ kind: 'add' })}>Add report</button>
              <button onClick={() => show('Evidence')}>Report queue</button>
              <button onClick={() => show('AI review')}>AI review</button>
              <button onClick={adjust}>Change urgency</button>
              <button onClick={() => setModal({ kind: 'log' })}>Analyst log</button>
              {!expanded && desk.history.length > 0 && <button onClick={undo}>Undo last</button>}
              <button onClick={() => setModal({ kind: 'help' })}>How it works</button>
              <button onClick={() => setModal({ kind: 'threats' })}>Threats and defences</button>
              <button className="guide-entry" onClick={() => tutorial(true)}>Tutorial</button>
              {!current && <button onClick={() => setModal({ kind: 'reset' })}>Reset</button>}
            </div>
          </details>
        </div>
      </header>
      <main ref={main} tabIndex={-1} className={expanded ? 'desk expanded' : 'desk'}>
        <nav aria-label="Review steps" className="steps">
          {(['Add', 'Read', 'Decide'] as const).map((name, index) =>
            <button key={name} aria-current={step === name ? 'step' : undefined}
              disabled={name !== 'Add' && !started}
              onClick={() => show(name === 'Decide' ? 'Staff warning' : name)}>
              <span aria-hidden="true">{index + 1}</span>{name}
            </button>)}
        </nav>
        {book.warning && <p role="alert">{book.warning}</p>}
        <div hidden={view !== 'Add'}>
          <CaseLoader key={resetCount} book={book} started={started} resume={() => show('Read')} done={changeCase} />
        </div>
        {view !== 'Add' && <section className="folder" aria-label="Selected file">
          {current && <p className="case-banner label"><bdi>{current.source.name}</bdi> · {current.saved ? 'Saved on this device' : 'Changes only in this tab'}</p>}
          {step === 'Read' && <div className="answer">
            <h1>{recommended ? 'Deal with this first' : 'Selected report'}</h1>
            {file.override
              ? <p className="pencil grouping">You chose {file.override.level.toLowerCase()} urgency. {file.override.note}</p>
              : <p className="machine grouping">{why}{subject ? <> in <bdi>“{subject}”</bdi></> : <> in {reason.report.id}</>}.</p>}
            {!expanded && <p>Check the original report before approving the draft warning. Nothing is sent automatically.</p>}
            <div className="cluster">
              {!expanded && <button className="btn primary" onClick={warn}>Review warning</button>}
              <button className="link" aria-expanded={expanded} aria-controls="evidence"
                onClick={() => show(expanded ? 'Read' : 'Evidence')}>{expanded ? 'Hide the evidence' : 'Show the evidence'}</button>
            </div>
          </div>}
          {view === 'Staff warning' && <Warning key={file.id + desk.log.length} file={file} inspect={inspect}
            edit={() => setModal({ kind: 'edit' })} approve={() => commit({ kind: 'approve' })} />}
          <div className="evidence-layout" id="evidence" hidden={!expanded}>
            <div>
              <nav className="tabs" aria-label="File views">
                {views.map(tab => <button key={tab} ref={node => { tabs.current[tab] = node }}
                  aria-pressed={tab === view} onClick={() => show(tab, record)}>{tab}</button>)}
              </nav>
              <div className="paper panel" key={resetCount + '/' + file.id}>
                {view === 'Evidence' && <Evidence file={file} links={links} inspect={inspect} split={split}
                  keptApart={desk.keptApart} separate={fileId => commit({ kind: 'keep-apart', fileId })}
                  merge={fileId => setModal({ kind: 'merge', fileId })} review={warn} />}
                {view === 'Report' && <ReportSheet file={file} report={report} inspect={inspect} split={split} />}
                <div hidden={view !== 'AI review'}>
                  <ModelReview key={resetCount + '/' + reviewKey} cached={() => reviews.current.get(reviewKey)}
                    remember={value => { reviews.current.set(reviewKey, value) }}
                    file={file} desk={desk} commit={commit} rules={() => show('Evidence')}
                    merge={fileId => setModal({ kind: 'merge', fileId })} />
                </div>
              </div>
            </div>
            <div className="queue-column" key={resetCount}>
              <Findings selected={selected} orders={orders} choose={choose} desk={desk} inspect={inspect}
                adjust={adjust} undo={undo} />
              <Queue orders={orders} desk={desk} choose={choose} />
              <SideGuide file={file} reportId={report.id} read={() => inspect(report.id)}
                threats={() => setModal({ kind: 'threats' })}
                compare={() => show('Evidence', report.id)} review={warn} />
            </div>
          </div>
        </section>}
      </main>
      <footer className="banner">Fictional exercise</footer>
      <div className="sr-only" role="status">{notice}</div>
      {!current && encore && <EncoreDialog close={closeEncore} />}
      {modal && <Dialog title={titles[modal.kind]} close={() => setModal(undefined)}>
        {modal.kind === 'add' && <Intake files={desk.files} full={total(desk.files) >= capacity} commit={commit} />}
        {modal.kind === 'edit' && <EditForm file={file} commit={commit} />}
        {modal.kind === 'help' && <Guide />}
        {modal.kind === 'log' && <AnalystLog desk={desk} undo={undo} />}
        {modal.kind === 'cases' && <OpenCases book={book} done={changeCase} create={() => { setModal(undefined); show('Add') }} />}
        {modal.kind === 'threats' && <Threats />}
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
