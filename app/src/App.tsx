import { closeInstructions, guideKey } from '../../tutorial/instructions'
import './summary.css'
import { useRef, useState } from 'react'
import { Brief } from './components/Brief'
import { Banner, DeskNav } from './components/common'
import { AnalystLog, Findings, Judgement } from './components/Findings'
import { Inbox } from './components/Inbox'
import { ItemSheet } from './components/ItemSheet'
import { Trace } from './components/Trace'
import { useEcho } from './state/useEcho'
import { RegistryDemo } from './components/RegistryDemo'
import { CaseDialog } from './components/CaseDialog'
import { CaseShelf } from './components/CaseShelf'
import { EditClaims } from './components/EditClaims'
import { ModelReview } from './components/ModelReview'
import { AnalystChat } from './components/AnalystChat'
import '../../tutorial/guide.css'

type Tab = 'trace' | 'item' | 'brief'
const TABS: { id: Tab; label: string }[] = [
  { id: 'trace', label: 'Trace' },
  { id: 'item', label: 'Item' },
  { id: 'brief', label: 'Brief' },
]

export default function App() {
  const echo = useEcho()
  const [tab, setTab] = useState<Tab>('trace')
  const [selected, setSelected] = useState<string | undefined>()
  const [claimId, setClaimId] = useState(echo.caseFile.claims[0].id)
  const [confirmReset, setConfirmReset] = useState(false)
  const [caseOpen, setCaseOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [editingClaims, setEditingClaims] = useState(false)
  const [caseNumber, setCaseNumber] = useState(0)
  // The desk opens on a short summary. The full workspace is one press away, or at ?view=desk.
  const [detail, setDetail] = useState(() => new URLSearchParams(location.search).get('view') === 'desk')
  const [step, setStep] = useState<'add' | 'read' | 'decide'>('read')
  // The record list is one press away, so the desk opens on the trace and the findings only.
  const [records, setRecords] = useState(false)
  const [chatSession, setChatSession] = useState(0)
  const findings = useRef<HTMLElement>(null)
  const desk = useRef<HTMLElement>(null)
  const reveal = () => {
    if (window.matchMedia('(max-width: 950px)').matches) requestAnimationFrame(() => desk.current?.scrollIntoView({ block: 'start' }))
  }

  const trace = (id: string) => {
    setClaimId(id)
    setTab('trace')
    findings.current?.scrollTo({ top: 0 })
    reveal()
  }
  const open = (id: string) => {
    setSelected(id)
    setTab('item')
    reveal()
  }
  const reset = () => {
    echo.reset()
    setChatSession(n => n + 1)
    setSelected(undefined)
    trace(echo.caseFile.claims[0].id)
    setConfirmReset(false)
  }
  const changeCase = () => {
    setSelected(undefined)
    setConfirmReset(false)
    setCaseOpen(false)
    setShelfOpen(false)
    setEditingClaims(false)
    setCaseNumber(n => n + 1)
    setStep('read')
    trace('C1')
  }

  if (echo.demo) {
    const leave = () => {
      echo.endDemo()
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.guide-entry')?.focus())
    }
    return (
      <main className="guide-page">
        <header className="guide-bar">
          {location.protocol !== 'file:' && import.meta.env.VITE_DESKS ? <a href="../" aria-label="ECHO home">ECHO</a> : <strong>ECHO</strong>}
          <span>Guided demo / Fictional data</span>
          <button type="button" onClick={leave}>Exit demo</button>
        </header>
        <RegistryDemo echo={echo} onExit={leave} />
      </main>
    )
  }

  const dialogs = (
    <>
      {echo.warning && <p role="alert" className="bg-sheet px-4 py-1">{echo.warning}</p>}
      {caseOpen && <CaseDialog
        onLoad={(file, name, ask) => { echo.loadCase(file, name, ask); changeCase() }}
        onImportBackup={text => { echo.importBackup(text); changeCase() }} onClose={() => setCaseOpen(false)} />}
      {shelfOpen && <CaseShelf echo={echo} onSwitch={changeCase} onClose={() => setShelfOpen(false)}
        onNew={() => { setShelfOpen(false); setCaseOpen(true) }} />}
      {editingClaims && <EditClaims echo={echo} onSaved={changeCase} onClose={() => setEditingClaims(false)} />}
    </>
  )

  if (!detail) {
    const all = echo.current.assessment.findings
    const lead = all[0]
    const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
    const copies = lead.origins.filter(o => o.counted).reduce((n, o) => n + o.copies.length, 0)
    const STEPS = [['add', 'Add'], ['read', 'Read'], ['decide', 'Decide']] as const
    return (
      <div className="app-shell registry-summary flex min-h-screen flex-col bg-desk">
        <header className="summary-header flex flex-wrap items-center justify-between">
          <Banner custom={echo.custom} />
          <DeskNav />
          <details className="desk-help" onKeyDown={guideKey}>
            <summary>Instructions</summary>
            <aside aria-label="Registry instructions">
              <div className="help-heading">
                <h2>Registry guide</h2>
                <button type="button" onClick={closeInstructions} aria-label="Close instructions">Close</button>
              </div>
              <ol>
                <li><strong>1. Add a case</strong>Choose <strong>New case</strong> under <strong>Add</strong>. Paste one report per paragraph or import JSON, CSV or a text-based PDF.</li>
                <li><strong>2. Trace the claim</strong>Choose <strong>Show the evidence</strong>. Open a stack to see copies. Choose <strong>Records</strong> to inspect and grade each report.</li>
                <li><strong>3. Decide what to say</strong>Return to <strong>Summary</strong>. Choose <strong>Decide</strong>, open the brief and check the cited records before downloading it.</li>
              </ol>
              <p className="help-note">A traced source is the earliest record found in this case. Check it before relying on it.</p>
              <button type="button" className="help-link" onClick={() => echo.startDemo()}>Start tutorial</button>
            </aside>
          </details>
          <button type="button" className="header-tutorial" onClick={() => echo.startDemo()}>Tutorial</button>
        </header>
        {dialogs}
        <main className="mx-auto w-full max-w-[960px] flex-1 p-3 sm:p-6">
          <div className="border border-ink bg-sheet px-4 py-6 wrap-anywhere sm:px-10 sm:py-8" style={{ fontSize: 18, lineHeight: '28px' }}>
            <nav aria-label="Steps" className="no-print flex flex-wrap items-center gap-x-3 gap-y-2 text-body sm:gap-x-8 sm:text-[18px]">
              {STEPS.map(([id, label], i) => (
                <button key={id} type="button" aria-current={step === id ? 'step' : undefined} onClick={() => setStep(id)}
                  className="link whitespace-nowrap font-form step-link">
                  {i + 1} {label}
                </button>
              ))}
              <button type="button" className="link ml-auto step-tutorial" onClick={() => echo.startDemo()}>Tutorial</button>
            </nav>

            {step === 'add' && (
              <section className="mt-8">
                <h1 className="font-form text-question font-semibold">Trace a claim across reports</h1>
                <p className="mt-3 max-w-[70ch]">
                  {echo.custom ? `You’re working on “${echo.active.name}”.` : 'The Northbridge example contains 24 fictional records.'} Choose New case to paste reports or upload a file. Registry will trace the sources and draft a brief.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button type="button" className="btn btn-primary" onClick={() => setCaseOpen(true)}>New case</button>
                  <button type="button" className="link" onClick={() => setShelfOpen(true)}>Open cases</button>
                  <button type="button" className="link" onClick={() => setStep('read')}>Carry on with this case</button>
                </div>
              </section>
            )}

            {step === 'read' && (
              <section className="mt-8">
                <p className="summary-question">{echo.custom ? echo.caseFile.question : 'Has the Northbridge staff portal been compromised?'}</p>
                <h1 className="mt-1 font-form font-semibold" style={{ fontSize: 40, lineHeight: '46px' }}>
                  {count(lead.mentions.length, 'report')}, {count(lead.tracedOrigins, 'source')}.
                </h1>
                <p className="mt-4 max-w-[70ch]">
                  {lead.tracedOrigins === 0
                    ? 'None of these reports leads back to a source that is still included in the assessment.'
                    : copies === 0
                      ? 'None of these reports cites another one, so each report we could place counts as its own source.'
                      : `${copies} of the ${lead.mentions.length} reports copy or cite ${lead.tracedOrigins === 1 ? 'one original report' : `${lead.tracedOrigins} original reports`}, so we count them once.`}
                  {lead.unresolvedLinks > 0 && ` We couldn't trace ${count(lead.unresolvedLinks, 'report')} to anything.`}
                  {lead.firstHand.length === 0 && ' Nobody with first-hand knowledge has confirmed the claim.'}
                </p>
                {all.slice(1).map(f => (
                  <p key={f.claimId} className="mt-2 max-w-[70ch]">
                    {f.short}: {count(f.mentions.length, 'report')}, {count(f.tracedOrigins, 'source')}.
                  </p>
                ))}
                <p className="summary-hint">Choose Add for your own reports or Decide to review the brief.</p>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button type="button" className="btn btn-primary" onClick={() => { setTab('trace'); setDetail(true) }}>Show the evidence</button>
                  <button type="button" className="link" onClick={() => setStep('decide')}>Review suggested action</button>
                </div>
              </section>
            )}

            {step === 'decide' && (
              <section className="mt-8">
                <p className="label">Suggested action</p>
                <h1 className="mt-1 font-form text-question font-semibold">{echo.current.assessment.judgement}</h1>
                <p className="mt-4 max-w-[70ch]">{echo.current.assessment.nextAction}</p>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button type="button" className="btn btn-primary" onClick={() => { setTab('brief'); setDetail(true) }}>Open the brief</button>
                  <button type="button" className="link" onClick={() => { setTab('trace'); setDetail(true) }}>Show the evidence</button>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell registry-workspace flex h-screen flex-col bg-desk">
      <div className="flex flex-wrap items-center justify-between">
        <Banner custom={echo.custom} />
        <DeskNav />
      </div>
      <header className="registry-header no-print flex items-center gap-3 border-y border-ink bg-sheet px-4 py-2">
        <span className="stamp border border-ink px-2 text-heading">ECHO Registry</span>
        <h1 className="min-w-0 flex-1 font-form text-question font-semibold wrap-anywhere">
          {echo.sessionNamed && <small>{echo.active.name}</small>}
          {echo.custom ? echo.caseFile.question : 'Assess the staff portal warning'}
        </h1>
        <button type="button" className="btn btn-small" onClick={() => setDetail(false)}>Summary</button>
        <button type="button" className="btn btn-small" aria-pressed={records} onClick={() => setRecords(!records)}>{records ? 'Hide records' : `Records (${echo.current.derived.items.length})`}</button>
        <button type="button" className="btn btn-small" aria-haspopup="dialog" aria-expanded={shelfOpen} onClick={() => {
          setConfirmReset(false)
          setShelfOpen(true)
        }}>Open cases</button>
        <button type="button" className="btn btn-small" aria-haspopup="dialog" onClick={() => {
          setConfirmReset(false)
          setCaseOpen(true)
        }}>New case</button>
        <button type="button" className="guide-entry" onClick={() => {
          setConfirmReset(false)
          echo.startDemo()
        }}>Tutorial</button>
        {confirmReset ? (
          <span className="flex items-center gap-2">
            <span className="label">{echo.pendingEdit ? 'Reset will discard this draft and clear the log.' : 'Reset will clear the log and restore the opening case.'}</span>
            <button type="button" className="btn btn-small btn-primary" onClick={reset}>
              Reset case
            </button>
            <button type="button" className="btn btn-small" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-small" onClick={() => setConfirmReset(true)}>
            Reset case
          </button>
        )}
        <span className="urgency text-right">
          <span className="label block">Incident urgency</span>
          <span className="stamp text-heading">{echo.caseFile.urgency}</span>
        </span>
      </header>

      {dialogs}
      <main key={caseNumber} className={`app-main grid min-h-0 flex-1 gap-2 p-2 ${records ? 'grid-cols-[270px_minmax(0,1fr)_360px]' : 'grid-cols-[minmax(0,1fr)_360px]'}`}>
        {records && <Inbox echo={echo} selected={selected} onSelect={open} />}

        <section ref={desk} className="flex min-h-0 flex-col">
          <div role="tablist" aria-label="Registry desk" className="no-print flex">
            {TABS.map((t) => (
              <button key={t.id} id={'tab-' + t.id} type="button" role="tab" aria-controls="desk-page"
                aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="tab"
                aria-describedby={t.id === 'brief' && echo.pendingEdit ? 'pending-edit' : undefined}
                onClick={() => setTab(t.id)}
                onKeyDown={e => {
                  const i = TABS.indexOf(t)
                  const next = e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length
                    : e.key === 'ArrowRight' ? (i + 1) % TABS.length
                    : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1
                  if (next < 0) return
                  e.preventDefault()
                  setTab(TABS[next].id)
                  document.getElementById('tab-' + TABS[next].id)?.focus()
                }}>
                {t.label}
              </button>
            ))}
            {echo.pendingEdit && <span id="pending-edit" className="label self-center pl-3 text-sheet" role="status">Unsaved brief edit</span>}
          </div>
          <div key={tab === 'item' ? 'item-' + selected : tab} role="tabpanel" id="desk-page" aria-labelledby={'tab-' + tab} className={`print-flow min-h-0 flex-1 border border-ink bg-folder ${tab !== 'trace' ? 'overflow-y-auto' : ''}`}>
            {tab === 'trace' && <Trace echo={echo} claimId={claimId} onClaim={trace} selected={selected} onSelect={setSelected} onOpen={open}
              onEditClaims={() => setEditingClaims(true)} />}
            {tab === 'item' && <ItemSheet echo={echo} itemId={selected} onSelect={open} />}
            {tab === 'brief' && <Brief echo={echo} onSelect={open} />}
          </div>
        </section>

        <aside ref={findings} aria-label="Findings and analyst log" className="no-print flex min-h-0 flex-col gap-2 overflow-y-auto">
          <Judgement echo={echo} onBrief={() => { setTab('brief'); reveal() }} />
          {echo.custom && <ModelReview echo={echo} onTrace={trace} onSelect={open} />}
          <Findings
            echo={echo}
            activeClaim={claimId}
            onSelect={open}
            onTrace={trace}
            tracing={tab === 'trace'}
          />
          <AnalystLog echo={echo} onSelect={open} />
        </aside>
      </main>
      <Banner custom={echo.custom} />
      <AnalystChat key={caseNumber + '-' + chatSession} echo={echo} claimId={claimId} selected={selected} onSelect={open} />
    </div>
  )
}
