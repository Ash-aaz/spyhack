import { useCallback, useMemo, useRef, useState, type MouseEvent } from 'react'
import { apply, start, total, type Action, type Decision } from './desk'
import { Evidence, ReportSheet } from './Evidence'
import { requestsEncore } from './encore'
import { EncoreDialog } from './EncoreDialog'
import { exercise } from './exercise'
import { alternatives, orderFiles } from './files'
import { DecisionForm, Dialog, EditForm, Intake } from './Forms'
import { Guide, SideGuide, Threats } from './Guide'
import { ModelReview } from './ModelReview'
import type { Suggestions } from './model'
import { Findings, Queue } from './panels'
import { capacity } from './records'
import { Warning } from './WarningSheet'

const views = ['Evidence', 'Report', 'Staff warning', 'AI review'] as const
type View = typeof views[number]
type Modal = Decision | { kind: 'add' | 'edit' | 'help' | 'reset' | 'threats' }
  | { kind: 'leave', href: string }
const titles = {
  add: 'Add a staff report', split: 'Split a report', merge: 'Merge files', edit: 'Edit warning',
  help: 'How the desk works', reset: 'Reset exercise', rank: 'Change urgency', leave: 'Leave Response?',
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
        ? <span key={name} className="btn primary" aria-current="page">{name}</span>
        : name !== 'ECHO' && present && !present.includes(name.toLowerCase())
          ? <span key={name} className="btn" aria-disabled="true" title="Not included in this build">{name}</span>
          : <a key={name} className="btn" href={href} onClick={e => follow(e, href)}>{name}</a>)}
    </nav>
  )
}

export default function App() {
  const [resetCount, setResetCount] = useState(0)
  const [desk, setDesk] = useState(() => start(exercise))
  const [view, setView] = useState<View>('Evidence')
  const [record, setRecord] = useState('')
  const [modal, setModal] = useState<Modal>()
  const [encore, setEncore] = useState(false)
  const closeEncore = useCallback(() => setEncore(false), [])
  const [notice, setNotice] = useState('')
  const tabs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({})
  const panel = useRef<HTMLDivElement>(null)
  const reviews = useRef(new Map<string, Suggestions>())
  const reviewKey = desk.selected + '/' + desk.files.map(f => f.reports.map(r => r.id).join(',')).join('|')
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
  function followStep(next: View) {
    show(next, report.id)
    const tab = tabs.current[next]
    tab?.focus({ preventScroll: true })
    tab?.scrollIntoView({ block: 'start' })
  }
  function choose(id: string) {
    setDesk(apply(desk, { kind: 'select', id }, new Date()))
    show('Evidence')
  }
  function commit(action: Action) {
    const next = apply(desk, action, new Date())
    setDesk(next)
    setModal(undefined)
    if (next === desk) return
    if (action.kind === 'add' && requestsEncore(action.input)) setEncore(true)
    setNotice(next.log.at(-1)?.text || '')
    if (action.kind === 'add' || action.kind === 'merge' || action.kind === 'split') show('Evidence')
    if (action.kind === 'undo') show(view === 'Staff warning' ? view : 'Evidence')
    if (action.kind === 'approve' || action.kind === 'edit' || action.kind === 'adopt') show('Staff warning')
    if (action.kind === 'rank' && view === 'AI review') show('Evidence')
  }
  function reset() {
    reviews.current.clear()
    setResetCount(count => count + 1)
    setDesk(start(exercise))
    setModal(undefined)
    show('Evidence')
    setNotice('Exercise reset. Forty reports on file.')
  }
  const inspect = (id: string) => show('Report', id)
  const split = (reportId: string) => setModal({ kind: 'split', reportId })

  return (
    <div className="shell">
      <header>
        <div className="banner stamp">Fictional exercise</div>
        <div className="masthead">
          <DeskNav confirmLeave={desk.log.length ? href => setModal({ kind: 'leave', href }) : undefined} />
          <h1>Review staff reports by urgency</h1>
          <div className="cluster">
            <button className="link" onClick={() => setModal({ kind: 'help' })}>How it works</button>
            <button className="btn" onClick={() => setModal({ kind: 'reset' })}>Reset</button>
            <button className="btn primary" onClick={() => setModal({ kind: 'add' })}>Add report</button>
          </div>
        </div>
      </header>
      <main>
        <div className="queue-column" key={resetCount}>
          <Queue orders={orders} desk={desk} choose={choose} />
          <SideGuide file={file} reportId={report.id} read={() => followStep('Report')}
            threats={() => setModal({ kind: 'threats' })}
            compare={() => followStep('Evidence')} review={() => followStep('Staff warning')} />
        </div>
        <section className="folder" aria-label="Selected file">
          <nav className="tabs" aria-label="File views">
            {views.map(tab => <button key={tab} ref={node => { tabs.current[tab] = node }}
              aria-pressed={tab === view} onClick={() => show(tab, record)}>{tab}</button>)}
          </nav>
          <div className="paper panel scroll" key={file.id} ref={panel}>
            {view === 'Evidence' && <Evidence file={file} links={links} inspect={inspect} split={split}
              keptApart={desk.keptApart} separate={fileId => commit({ kind: 'keep-apart', fileId })}
              merge={fileId => setModal({ kind: 'merge', fileId })} review={() => show('Staff warning')} />}
            {view === 'Report' && <ReportSheet file={file} report={report} inspect={inspect} split={split} />}
            {view === 'Staff warning' && <Warning key={file.id + desk.log.length} file={file} inspect={inspect}
              edit={() => setModal({ kind: 'edit' })} approve={() => commit({ kind: 'approve' })} />}
            <div hidden={view !== 'AI review'}>
              <ModelReview key={resetCount + '/' + reviewKey} cached={() => reviews.current.get(reviewKey)}
                remember={value => { reviews.current.set(reviewKey, value) }}
                file={file} desk={desk} commit={commit} rules={() => show('Evidence')}
                merge={fileId => setModal({ kind: 'merge', fileId })} />
            </div>
          </div>
        </section>
        <Findings selected={selected} orders={orders} choose={choose} desk={desk} inspect={inspect}
          adjust={() => setModal({ kind: 'rank', level: file.override?.level })} undo={() => commit({ kind: 'undo' })} />
      </main>
      <footer className="banner stamp">Fictional exercise</footer>
      <div className="sr-only" role="status">{notice}</div>
      {encore && <EncoreDialog close={closeEncore} />}
      {modal && <Dialog title={titles[modal.kind]} close={() => setModal(undefined)}>
        {modal.kind === 'add' && <Intake files={desk.files} full={total(desk.files) >= capacity} commit={commit} />}
        {modal.kind === 'edit' && <EditForm file={file} commit={commit} />}
        {modal.kind === 'help' && <Guide />}
        {modal.kind === 'threats' && <Threats />}
        {modal.kind === 'leave' && <>
          <p>Leaving will clear the reports you added and the decisions in your analyst log.</p>
          <a className="btn primary" href={modal.href}>Leave Response</a>
        </>}
        {modal.kind === 'reset' && <>
          <p>Resetting restores the 40 exercise reports. You will lose the changes and drafts in this tab, and the analyst log will be cleared.</p>
          <button className="btn primary" onClick={reset}>Reset exercise</button>
        </>}
        {(modal.kind === 'merge' || modal.kind === 'split' || modal.kind === 'rank')
          && <DecisionForm file={file} links={links} mode={modal} commit={commit} />}
      </Dialog>}
    </div>
  )
}
