import type { ReactNode } from 'react'
import type { Echo } from '../state/useEcho'
import { Instructions } from './Instructions'

const STEPS = [['add', 'Add'], ['read', 'Read'], ['decide', 'Decide']] as const
export type SummaryStep = typeof STEPS[number][0]

interface SummaryProps {
  echo: Echo
  step: SummaryStep
  onStep: (step: SummaryStep) => void
  onNew: () => void
  onOpen: () => void
  onDesk: (tab: 'trace' | 'brief', showRecords?: boolean) => void
  dialogs: ReactNode
}

const headingStyle = { fontSize: 32, lineHeight: '38px', letterSpacing: '-.02em' }
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// The brief needs the full action. Here its first sentence can already be the heading.
function actionBelowHeading(judgement: string, nextAction: string) {
  if (!/[.!?]$/.test(judgement) || !nextAction.startsWith(judgement)) return nextAction
  const rest = nextAction.slice(judgement.length)
  return /^\S/.test(rest) ? nextAction : rest.trimStart()
}

export function RegistrySummary({ echo, step, onStep, onNew, onOpen, onDesk, dialogs }: SummaryProps) {
  const { findings, judgement, nextAction } = echo.current.assessment
  const lead = findings[0]
  const copies = lead.origins.filter(o => o.counted).reduce((n, o) => n + o.copies.length, 0)
  const action = actionBelowHeading(judgement, nextAction)
  return (
    <div className="app-shell min-h-screen bg-sheet" style={{ fontSize: 18, lineHeight: '28px' }}>
      <div className="stamp bg-desk py-1 text-center text-sheet" style={{ fontSize: 13, letterSpacing: '.08em' }}>
        Fictional exercise{echo.custom ? '' : ' / Northbridge example'}
      </div>
      <header className="no-print mx-auto flex items-center justify-between border-b border-ink" style={{ width: 'min(960px, 100% - 48px)', padding: '19px 0' }}>
        <nav aria-label="Desks" className="flex flex-wrap items-center" style={{ gap: 28 }}>
          <a href="../" style={{ textDecoration: 'none', fontSize: 26, lineHeight: 1.1, fontWeight: 700, letterSpacing: '-.045em' }}>ECHO</a>
          <span aria-current="page" style={{ fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 6, textDecorationThickness: 2 }}>Registry</span>
        </nav>
        <Instructions onTutorial={echo.startDemo} />
        <details className="relative">
          <summary className="cursor-pointer" style={{ listStyle: 'none' }}>More</summary>
          <div className="absolute right-0 z-10 mt-2 flex w-56 flex-col gap-2 border border-ink bg-sheet p-4">
            <button type="button" className="link text-left" onClick={onNew}>New case</button>
            <button type="button" className="link text-left" onClick={onOpen}>Open cases</button>
            <button type="button" className="link text-left" onClick={() => onDesk('trace', true)}>Records and full desk</button>
            <button type="button" className="link text-left" onClick={echo.startDemo}>Tutorial</button>
          </div>
        </details>
      </header>
      {dialogs}
      <main className="mx-auto" style={{ width: 'min(960px, 100% - 48px)', padding: '36px 0 48px' }}>
        <div>
          <nav aria-label="Steps" className="no-print flex" style={{ gap: 28, marginBottom: 36 }}>
            {STEPS.map(([id, label], i) => (
              <button key={id} type="button" aria-current={step === id ? 'step' : undefined} onClick={() => onStep(id)}
                className="flex flex-1 items-baseline text-left font-form"
                style={{ gap: 9, padding: '0 0 10px', background: 'none', border: 0, borderBottom: `2px solid var(--color-${step === id ? 'ink' : 'folder'})`, color: `var(--color-${step === id ? 'ink' : 'desk'})`, fontWeight: step === id ? 600 : 400 }}>
                <span style={{ fontSize: 15 }}>{i + 1}</span>{label}
              </button>
            ))}
          </nav>

          {step === 'add' && (
            <section>
              <h1 className="font-form font-semibold" style={headingStyle}>Start with a set of reports about one claim.</h1>
              <p className="mt-3 max-w-[70ch]">
                {echo.custom ? `The case "${echo.active.name}" is loaded.` : 'The Northbridge example is loaded, which has 24 made-up records about a staff portal.'} You can
                also load your own records by pasting them or by choosing a file.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button type="button" className="btn btn-primary" onClick={onNew}>New case</button>
                <button type="button" className="link" onClick={onOpen}>Open cases</button>
                <button type="button" className="link" onClick={() => onStep('read')}>Carry on with this case</button>
              </div>
            </section>
          )}

          {step === 'read' && (
            <section>
              <p className="label">{echo.custom ? echo.caseFile.question : 'Has the Northbridge staff portal been compromised?'}</p>
              <h1 className="mt-1 font-form font-semibold" style={headingStyle}>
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
              {findings.slice(1).map(f => (
                <p key={f.claimId} className="mt-2 max-w-[70ch]">
                  {f.short}: {count(f.mentions.length, 'report')}, {count(f.tracedOrigins, 'source')}.
                </p>
              ))}
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button type="button" className="btn btn-primary" onClick={() => onDesk('trace')}>Show the evidence</button>
                <button type="button" className="link" onClick={() => onStep('decide')}>What we'd do about it</button>
              </div>
            </section>
          )}

          {step === 'decide' && (
            <section>
              <p className="label">Suggested action</p>
              <h1 className="mt-1 font-form font-semibold" style={headingStyle}>{judgement}</h1>
              {action && <p className="mt-4 max-w-[70ch]">{action}</p>}
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button type="button" className="btn btn-primary" onClick={() => onDesk('brief')}>Open the brief</button>
                <button type="button" className="link" onClick={() => onDesk('trace')}>Show the evidence</button>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
