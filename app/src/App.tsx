import { useRef, useState } from 'react'
import { Brief } from './components/Brief'
import { Banner, DeskNav } from './components/common'
import { AnalystLog, Findings, Judgement } from './components/Findings'
import { Inbox } from './components/Inbox'
import { ItemSheet } from './components/ItemSheet'
import { Trace } from './components/Trace'
import { useEcho } from './state/useEcho'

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
  const findings = useRef<HTMLElement>(null)

  const trace = (id: string) => {
    setClaimId(id)
    setTab('trace')
    findings.current?.scrollTo({ top: 0 })
  }
  const open = (id: string) => {
    setSelected(id)
    setTab('item')
  }
  const reset = () => {
    echo.reset()
    setSelected(undefined)
    trace(echo.caseFile.claims[0].id)
    setConfirmReset(false)
  }

  return (
    <div className="app-shell flex h-screen flex-col bg-desk">
      <div className="flex flex-wrap items-center justify-between">
        <Banner />
        <DeskNav />
      </div>
      <header className="no-print flex items-center gap-4 border-y border-ink bg-sheet px-4 py-2">
        <span className="stamp border border-ink px-2 text-heading">ECHO Registry</span>
        <h1 className="flex-1 font-form text-question font-semibold">{echo.caseFile.question}</h1>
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
        <span className="text-right">
          <span className="label block">Incident urgency</span>
          <span className="stamp text-heading">{echo.caseFile.urgency}</span>
        </span>
      </header>

      <main className="app-main grid min-h-0 flex-1 grid-cols-[300px_minmax(0,1fr)_360px] gap-2 p-2">
        <Inbox echo={echo} selected={selected} onSelect={open} />

        <section className="flex min-h-0 flex-col">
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
            {tab === 'trace' && <Trace echo={echo} claimId={claimId} onClaim={trace} selected={selected} onSelect={setSelected} onOpen={open} />}
            {tab === 'item' && <ItemSheet echo={echo} itemId={selected} onSelect={open} />}
            {tab === 'brief' && <Brief echo={echo} onSelect={open} />}
          </div>
        </section>

        <aside ref={findings} aria-label="Findings and analyst log" className="no-print flex min-h-0 flex-col gap-2 overflow-y-auto">
          <Judgement echo={echo} onBrief={() => setTab('brief')} />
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
      <Banner />
    </div>
  )
}
