import { useMemo, useState } from 'react'
import { focusStory } from './engine/analyse.ts'
import { applyVerification, decide } from './engine/decision.ts'
import type { Ref } from './engine/types.ts'
import { Banner, DeskSwitcher } from './components/common.tsx'
import { Limits } from './components/Limits.tsx'
import { Reading } from './components/Reading.tsx'
import { Register } from './components/Register.tsx'
import { Sheet } from './components/Sheet.tsx'
import { AnalystLog, CautionsBox, NextBox, SourcesBox, StandingBox } from './components/Side.tsx'
import { Trace } from './components/Trace.tsx'
import { useCheck } from './state/useCheck.ts'

type Tab = 'reading' | 'trace' | 'sheet' | 'limits'
const TABS: { id: Tab; label: string }[] = [
  { id: 'reading', label: 'Reading' },
  { id: 'trace', label: 'Trace' },
  { id: 'sheet', label: 'Sheet' },
  { id: 'limits', label: 'Limits' },
]

export default function App() {
  const check = useCheck()
  const [tab, setTab] = useState<Tab>('reading')
  const [selected, setSelected] = useState<string | undefined>()
  const [sentence, setSentence] = useState<number | undefined>()
  const [confirmReset, setConfirmReset] = useState(false)
  const reports = check.current.derived.reports
  const fictional = reports.some((r) => r.example)
  const current = reports.find((r) => r.id === selected)?.id ?? reports[reports.length - 1]?.id
  // The standing is read for the selected report alone, so a pasted article is never pooled with an example.
  const now = check.current
  const prev = check.previous
  const focus = useMemo(() => focusStory(now.story, current, now.derived.remarks), [now, current])
  const verification = current ? now.derived.verifications[current] : undefined
  const checked = useMemo(() => (focus ? applyVerification(focus, verification) : undefined), [focus, verification])
  const decision = useMemo(() => (focus ? decide(focus, verification) : undefined), [focus, verification])
  const focusBefore = useMemo(() => (prev ? focusStory(prev.story, current, prev.derived.remarks) : undefined), [prev, current])

  const openReport = (id: string) => {
    setSelected(id)
    setSentence(undefined)
    setTab('reading')
  }
  const onRef = (r: Ref) => {
    setSelected(r.reportId)
    setSentence(r.sentence)
    setTab('reading')
  }
  const reset = () => {
    check.reset()
    setSelected(undefined)
    setSentence(undefined)
    setTab('reading')
    setConfirmReset(false)
  }

  return (
    <div className="app-shell flex h-screen flex-col bg-desk">
      <Banner fictional={fictional} />
      <header className="no-print flex items-center gap-4 border-y border-ink bg-sheet px-4 py-2">
        <DeskSwitcher />
        <span className="stamp border border-ink px-2 text-heading">ECHO Check</span>
        <h1 className="flex-1 font-form text-question font-semibold">ECHO Check shows which sources a report gives for each of its claims.</h1>
        {confirmReset ? (
          <span className="flex items-center gap-2">
            <span className="label">Clear every filed report and the analyst log, and start a new case?</span>
            <button type="button" className="btn btn-small btn-primary" onClick={reset}>
              New case
            </button>
            <button type="button" className="btn btn-small" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-small" onClick={() => setConfirmReset(true)}>
            New case
          </button>
        )}
      </header>

      <main className="app-main grid min-h-0 flex-1 grid-cols-[300px_minmax(0,1fr)_360px] gap-2 p-2">
        <Register check={check} selected={current} onSelect={openReport} />

        <section className="flex min-h-0 flex-col">
          <div role="tablist" className="no-print flex">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="tab" onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" className={`print-flow min-h-0 flex-1 overflow-y-auto border border-ink ${tab === 'trace' ? 'bg-folder' : 'bg-sheet'}`}>
            {tab === 'reading' && <Reading check={check} reportId={current} sentence={sentence} onSentence={setSentence} focus={focus} verification={verification} />}
            {tab === 'trace' && <Trace check={check} onRef={onRef} />}
            {tab === 'sheet' && <Sheet check={check} story={focus} onRef={onRef} />}
            {tab === 'limits' && <Limits />}
          </div>
        </section>

        <aside className="no-print flex min-h-0 flex-col gap-2 overflow-y-auto">
          <StandingBox check={check} story={checked} before={focusBefore} decision={decision} onRef={onRef} />
          <SourcesBox story={focus} verification={verification} onRef={onRef} />
          <CautionsBox story={focus} onRef={onRef} />
          <NextBox story={focus} onRef={onRef} />
          <AnalystLog check={check} onRef={onRef} />
        </aside>
      </main>
      <Banner fictional={fictional} />
    </div>
  )
}
