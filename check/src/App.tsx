import { closeInstructions, guideKey } from '../../tutorial/instructions'
import { useMemo, useRef, useState } from 'react'
import { CheckDemo } from './CheckDemo'
import { changeTutorial, inTutorial } from '../../tutorial/navigation'
import '../../tutorial/guide.css'
import { focusStory } from './engine/analyse.ts'
import { applyVerification, decide } from './engine/decision.ts'
import type { Ref } from './engine/types.ts'
import { Banner, DeskSwitcher } from './components/common.tsx'
import { Limits } from './components/Limits.tsx'
import { Reading, WebCheck } from './components/Reading.tsx'
import { Register } from './components/Register.tsx'
import { NewCase, OpenCases } from './components/Cases.tsx'
import './first-report.css'
import { Sheet } from './components/Sheet.tsx'
import { AnalystLog } from './components/Side.tsx'
import { Answer, DecideStep, Evidence, Stepper } from './components/Steps.tsx'
import { Trace } from './components/Trace.tsx'
import { stepFor, type Step } from './state/steps.ts'
import { useCheck } from './state/useCheck.ts'

/** Views reached from the More menu. 'steps' is the default Add, Read, Decide flow. */
type View = 'steps' | 'trace' | 'sheet' | 'limits' | 'log'
const VIEW_TITLES: Record<Exclude<View, 'steps'>, string> = { trace: 'Trace', sheet: 'Sheet', limits: 'Limits', log: 'Analyst log' }

export default function App() {
  const [demo, setDemo] = useState(inTutorial)
  function tutorial(show: boolean) {
    changeTutorial(show)
    setDemo(show)
  }
  const check = useCheck()
  const [view, setView] = useState<View>('steps')
  const [wanted, setWanted] = useState<Step | undefined>()
  const [selected, setSelected] = useState<string | undefined>()
  const [sentence, setSentence] = useState<number | undefined>()
  const [creating, setCreating] = useState(false)
  const more = useRef<HTMLDetailsElement>(null)
  const reports = check.current.derived.reports
  const hasReport = !!check.active && reports.length > 0
  const current = reports.find((r) => r.id === selected)?.id ?? reports[reports.length - 1]?.id
  // The standing is read for the selected report alone, so a pasted article is never pooled with an example.
  const now = check.current
  const prev = check.previous
  const focus = useMemo(() => focusStory(now.story, current, now.derived.remarks), [now, current])
  const verification = current ? now.derived.verifications[current] : undefined
  const checked = useMemo(() => (focus ? applyVerification(focus, verification) : undefined), [focus, verification])
  const decision = useMemo(() => (focus ? decide(focus, verification) : undefined), [focus, verification])
  const focusBefore = useMemo(() => (prev ? focusStory(prev.story, current, prev.derived.remarks) : undefined), [prev, current])
  const step = stepFor({ hasReport, hasDecision: !!decision, wanted })
  const fictional = step !== 'add' && reports.some((r) => r.example)

  const go = (v: View, s?: Step) => {
    setView(v)
    if (s) setWanted(s)
    if (more.current) more.current.open = false
    window.scrollTo({ top: 0 })
  }
  const openReport = (id: string) => {
    setSelected(id)
    setSentence(undefined)
    go('steps', 'read')
  }
  const onRef = (r: Ref) => {
    setSelected(r.reportId)
    setSentence(r.sentence)
    go('steps', 'read')
  }
  const switchCase = (id?: string) => {
    setSelected(id)
    setSentence(undefined)
    go('steps', 'read')
  }
  const newCase = () => {
    // A new case starts on Add with nothing selected. The current case stays in Open cases.
    setSelected(undefined)
    setCreating(true)
    go('steps', 'add')
  }
  const printSheet = () => {
    go('sheet')
    setTimeout(() => window.print(), 100)
  }

  return (
    <>
    {demo && (
      <main className="guide-page">
        <header className="guide-bar">
          {import.meta.env.VITE_DESKS ? <a href="../" aria-label="ECHO home">ECHO</a> : <strong>ECHO</strong>}
          <span>Guided demo / Fictional data</span>
          <button type="button" onClick={() => tutorial(false)}>Exit demo</button>
        </header>
        <CheckDemo onExit={() => tutorial(false)} />
      </main>
    )}
    <div hidden={demo} className="app-shell">
      <Banner fictional={fictional} />
      <header className="no-print check-header">
        <DeskSwitcher />
        <span className="check-name">ECHO Check{hasReport && check.active ? <span className="case-name">, {check.active.name}</span> : null}</span>
        <details className="desk-help" onKeyDown={guideKey}>
          <summary>Instructions</summary>
          <aside aria-label="Check instructions">
            <div className="help-heading">
              <h2>Check guide</h2>
              <button type="button" onClick={closeInstructions} aria-label="Close instructions">Close</button>
            </div>
            <ol>
              <li><strong>1. Add a story</strong>Paste an article or post and choose <strong>Read it</strong>. Use Link for a web page or File for a PDF, image or clip. You can also try the example.</li>
              <li><strong>2. Check the sources</strong>Select a marked sentence to see who it relies on. Check the quoted words and correct the label if needed. Open Trace across reports in More to compare stories.</li>
              <li><strong>3. Decide whether to share</strong>Review the suggested action and the next checks. Record your confidence and open the sheet for a printable summary.</li>
            </ol>
            <p className="help-note">A named source can still be wrong. Check the original before repeating a claim.</p>
            <button type="button" className="help-link" onClick={() => tutorial(true)}>Start tutorial</button>
          </aside>
        </details>
        <details ref={more} className="more-menu">
          <summary>More</summary>
          <div className="more-panel">
            {hasReport && <button type="button" className="menu-item" onClick={() => go('trace')}>Trace across reports</button>}
            {hasReport && <button type="button" className="menu-item" onClick={() => go('sheet')}>Sheet</button>}
            {hasReport && <button type="button" className="menu-item" onClick={() => go('log')}>Analyst log</button>}
            <button type="button" className="menu-item" onClick={() => go('limits')}>Limits</button>
            <hr />
            {check.active && <button type="button" className="menu-item" onClick={newCase}>New case</button>}
            <OpenCases check={check} onSwitch={() => { setCreating(false); switchCase() }} onNew={newCase} />
            <button type="button" className="menu-item guide-entry" onClick={() => tutorial(true)}>Tutorial</button>
          </div>
        </details>
      </header>
      {check.warning && <p role="alert" className="no-print warning">{check.warning}</p>}

      {view !== 'steps' ? (
        <main className="page print-flow">
          <p className="no-print back"><button type="button" className="link" onClick={() => go('steps')}>Back to the steps</button></p>
          <h2 className="step-title no-print">{VIEW_TITLES[view]}</h2>
          {view === 'trace' && <Trace check={check} onRef={onRef} />}
          {view === 'sheet' && <Sheet check={check} story={focus} onRef={onRef} />}
          {view === 'limits' && <Limits />}
          {view === 'log' && <AnalystLog check={check} onRef={onRef} />}
        </main>
      ) : (
        <main key={check.active?.id} className="page">
          <Stepper step={creating ? 'add' : step} hasReport={hasReport && !creating} hasDecision={!!decision} onStep={(s) => { setCreating(false); go('steps', s) }} />
          {creating || step === 'add' ? (
            <NewCase
              check={check}
              adding={hasReport && !creating}
              onOpen={(data) => {
                check.create(data)
                setCreating(false)
                switchCase(data.entries.length === 1 ? 'R-001' : undefined)
              }}
              onFiled={(id) => { setCreating(false); openReport(id) }}
              onCancel={hasReport ? () => { setCreating(false); go('steps', 'read') } : undefined}
            />
          ) : step === 'read' ? (
            <div className={reports.length > 1 ? 'read-grid' : ''}>
              {reports.length > 1 && <Register check={check} selected={current} onSelect={openReport} />}
              <div className="step">
                <Answer story={checked} before={focusBefore} decision={decision}>
                  {current && <WebCheck key={current} check={check} focus={focus} reportId={current} done={!!verification} />}
                </Answer>
                <Reading check={check} reportId={current} sentence={sentence} onSentence={setSentence} focus={focus} verification={verification} />
                <Evidence check={check} story={checked} verification={verification} onRef={onRef} />
                <p className="no-print"><button type="button" className="link" onClick={() => go('steps', 'decide')}>Go to Decide</button></p>
              </div>
            </div>
          ) : (
            <DecideStep check={check} story={focus} decision={decision} onRef={onRef} onSheet={() => go('sheet')} onPrint={printSheet} />
          )}
        </main>
      )}
      {fictional && <Banner fictional />}
    </div>
    </>
  )
}
