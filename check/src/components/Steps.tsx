import type { ReactNode } from 'react'
import { CAVEAT, type Story } from '../engine/analyse.ts'
import type { Decision, Verification } from '../engine/decision.ts'
import type { Level } from '../engine/types.ts'
import { dtg } from '../engine/dtg.ts'
import { cap } from '../lib/text.ts'
import type { Check } from '../state/useCheck.ts'
import { headline, stepOpen, STEPS, type Step } from '../state/steps.ts'
import { Cited, Refs, type OnRef } from './common.tsx'
import { Legend, ModelDescription } from './Reading.tsx'
import { CautionsBox, NextBox, SourcesBox } from './Side.tsx'

const LEVELS: Level[] = ['low', 'moderate', 'high']

export function Stepper({ step, hasReport, hasDecision, onStep }: { step: Step; hasReport: boolean; hasDecision: boolean; onStep: (s: Step) => void }) {
  return (
    <ol className="stepper no-print" aria-label="Steps">
      {STEPS.map((s, n) => (
        <li key={s.id}>
          <button type="button" aria-current={step === s.id ? 'step' : undefined} disabled={!stepOpen(s.id, { hasReport, hasDecision })} onClick={() => onStep(s.id)}>
            <span aria-hidden="true">{n + 1}</span> {s.label}
          </button>
        </li>
      ))}
    </ol>
  )
}

type Checked = Story & { modelReasons?: string[]; handlingLowered?: boolean }

/** The answer first: the decision, the standing in one sentence, and one line of numbers. */
export function Answer({ story, before, decision, children }: { story?: Checked; before?: Story; decision?: Decision; children?: ReactNode }) {
  const a = story?.reports[0]
  if (!story || !a) return <p>Pick a report to read.</p>
  const c = story.counts
  const relayed = Math.max(0, c.claims - c.named - c.anonOrNone)
  const changed = before && before.standing !== story.standing
  const parts = [`${c.named} with a named first-hand source`, relayed ? `${relayed} passed on from another outlet` : '', `${c.anonOrNone} with no named source`].filter(Boolean)
  return (
    <section className="answer">
      {decision && <h2 className={`step-title ${decision.outcome === 'rebut' ? 'machine' : ''}`}>{headline(decision.outcome)}</h2>}
      <p className={story.handlingLowered ? 'machine' : ''}>
        {changed && <span className="struck mr-2">{before.standing}</span>}
        {story.handling}
      </p>
      <p className="numbers">
        {c.claims} claim{c.claims === 1 ? '' : 's'}: {parts.join(', ')}.
      </p>
      {a.excluded && <p className="pencil">This report is excluded from the check, so it's left out of the counts across reports. We still show its own reading here.</p>}
      {children}
    </section>
  )
}

/** Everything behind the answer, collapsed by default. */
export function Evidence({ check, story, verification, onRef }: { check: Check; story?: Checked; verification?: Verification; onRef: OnRef }) {
  if (!story) return null
  const a = story.reports[0]
  const all = check.current.story.trace.counts
  return (
    <details className="evidence">
      <summary>Show the evidence</summary>
      <div>
        <section className="plain-section">
          <h3 className="heading">Reasons</h3>
          <ul className="list-disc pl-5">
            {story.reasons.map((r, n) => (
              <li key={n}>
                <Cited text={r.text} onRef={onRef} />
                <Refs refs={r.refs} onRef={onRef} />
              </li>
            ))}
          </ul>
          {story.modelReasons && story.modelReasons.length > 0 && (
            <div className="machine mt-2">
              <p>Suggested by the model, from a web search:</p>
              {story.modelReasons.map((r, n) => <p key={n}>{r}</p>)}
            </div>
          )}
          <p className="note mt-2">{CAVEAT}</p>
          <p className="note">
            Across all {all.reports} included report{all.reports === 1 ? '' : 's'} there {all.tracedOrigins === 1 ? 'is' : 'are'} {all.tracedOrigins} traced origin{all.tracedOrigins === 1 ? '' : 's'} and {all.unresolvedLinks} unresolved link{all.unresolvedLinks === 1 ? '' : 's'}. Trace, under More, shows how they connect.
          </p>
        </section>
        <SourcesBox story={story} verification={verification} onRef={onRef} />
        <CautionsBox story={story} onRef={onRef} />
        {a?.report.extracted && (
          <section className="plain-section">
            <h3 className="heading">{a.report.extracted.mime === 'application/pdf' ? 'Where the text came from' : 'What the model saw'}</h3>
            <ModelDescription x={a.report.extracted} hasText={a.sentences.length > 0} />
          </section>
        )}
        <section className="plain-section">
          <h3 className="heading">What the marks mean</h3>
          <Legend />
        </section>
      </div>
    </details>
  )
}

/** The Decide step: the decision with its reason, what to check next, confidence and the sheet. */
export function DecideStep({ check, story, decision, onRef, onSheet, onPrint }: { check: Check; story?: Story; decision?: Decision; onRef: OnRef; onSheet: () => void; onPrint: () => void }) {
  const id = story?.reports[0]?.report.id
  const conf = id ? check.current.derived.confidence[id] : undefined
  const confBefore = id ? check.previous?.derived.confidence[id] : undefined
  const confChanged = check.previous && confBefore && confBefore.level !== conf?.level
  return (
    <section className="step decide-step">
      {decision && (
        <div>
          <h2 className={`step-title ${decision.outcome === 'rebut' ? 'machine' : ''}`}>{headline(decision.outcome)}</h2>
          <p>{decision.reason}</p>
        </div>
      )}
      <NextBox story={story} onRef={onRef} />
      <section className="plain-section">
        <h3 className="heading">Your confidence in this report</h3>
        <div role="group" aria-label="Analyst confidence" className="segmented">
          {LEVELS.map((l) => (
            <button key={l} type="button" aria-pressed={conf?.level === l} disabled={!id} onClick={() => id && check.act({ kind: 'confidence', level: l, reportId: id })}>
              {cap(l)}
            </button>
          ))}
        </div>
        <p className="note mt-2">
          {confChanged && <span className="struck mr-2">{cap(confBefore.level)}</span>}
          {conf ? <span className="pencil">{cap(conf.level)}, set by {conf.initials} {dtg(conf.at)}.</span> : 'Not set yet.'}
        </p>
      </section>
      <div className="add-actions">
        <button type="button" className="btn btn-primary" onClick={onSheet}>Open the sheet</button>
        <button type="button" className="link" onClick={onPrint}>Print sheet</button>
      </div>
    </section>
  )
}
