import { useEffect, useRef, useState } from 'react'
import { analyseStory, focusStory } from './engine/analyse.ts'
import { CLS_TAG } from './engine/types.ts'
import { EXAMPLES } from './examples.ts'
import { reportId } from './state/log.ts'
import './check-demo.css'

// Use the same fictional reports and rules as the desk, without opening its persisted register.
function exercise() {
  const sample = EXAMPLES.find(example => example.key === 'circle')
  if (!sample) return
  const reports = sample.reports.map((report, i) => ({ ...report, id: reportId(i + 1), example: true }))
  const full = analyseStory(reports, new Set(), {})
  const { trace } = full
  const origin = trace.origins[0]?.heads[0]
  const lead = reports.find(report => report.id === origin)
  if (!lead) return
  const story = focusStory(full, lead.id, {})
  const headline = story?.reports[0].readings.find(r => r.claim && r.cls === 'none')
  const reading = story?.reports[0].readings.find(r => r.claim && r.cls === 'anon' && r.hit)
  // Multiple links are circular. Show the two publications that actually name one another.
  const links = trace.links.filter(link => link.circular && link.kind === 'explicit')
  const pair = links.filter(a => links.some(b => b.from === a.to && b.to === a.from))
  if (!story || !headline || !reading?.hit || pair.length !== 2) return
  return { reports, lead, trace, story, headline, reading, hit: reading.hit, pair }
}

export function CheckDemo({ onExit }: { onExit: () => void }) {
  const [demo] = useState(exercise)
  const [step, setStep] = useState(0)
  const [hint, setHint] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [step])

  if (!demo) return (
    <article className="guide">
      <header className="guide-heading">
        <h1 ref={title} tabIndex={-1}>The practice reports are unavailable</h1>
        <p>Open Check to inspect a report in the Reading tab.</p>
      </header>
      <footer className="guide-actions"><button type="button" className="guide-primary" onClick={onExit}>Open Check</button></footer>
    </article>
  )

  const { reports, lead, trace, story, headline, reading, hit, pair } = demo
  const { sentence } = reading
  const start = sentence.text.indexOf(hit.match)
  const count = trace.counts.reports
  const steps = [
    {
      title: 'Would you repeat this warning?',
      intro: 'You are the duty press officer. In Reading, select the line that cites an unnamed source.',
    },
    {
      title: 'The correspondent is unnamed',
      intro: `Reading shows why this sentence carries the ${CLS_TAG[reading.cls]} mark. Can the other reports confirm the story?`,
      action: `Trace all ${count} reports`,
    },
    {
      title: `${count} reports, ${trace.counts.tracedOrigins} traced origin`,
      intro: `Trace leads back to ${lead.source}. Two reports cite each other, so the update adds no independent confirmation.`,
      action: 'Open Check',
    },
  ]
  const current = steps[step]
  function show(next: number) {
    setHint('')
    setStep(next)
  }

  return (
    <article className="guide">
      <header className="guide-heading">
        <p className="guide-kicker">Check / Step {step + 1} of {steps.length}</p>
        <h1 ref={title} tabIndex={-1}>{current.title}</h1>
        <p>{current.intro}</p>
      </header>
      <section className="guide-evidence check-demo" aria-label={step === 2 ? 'Trace and sheet' : 'Reading'}>
        <div className="check-demo-line">
          <strong>{step === 2 ? 'Trace' : 'Reading'} / {lead.id} / {lead.source}</strong>
        </div>
        {step === 0 && <>
          {[headline, reading].map(line => (
            <button key={line.sentence.index} type="button" className="check-demo-sentence"
              onClick={() => line === reading ? show(1) : setHint('NONE means the headline gives no source. Look for a reference to a correspondent.')}>
              <span className="check-demo-tag">{CLS_TAG[line.cls]}</span>
              <span className="typed">{line.sentence.text}</span>
            </button>
          ))}
          <p role="status" className="check-demo-hint">{hint}</p>
        </>}
        {step === 1 && <>
          <blockquote className="typed check-demo-source">
            {sentence.text.slice(0, start)}<mark>{hit.match}</mark>{sentence.text.slice(start + hit.match.length)}
          </blockquote>
          <div className="check-demo-reason">
            <strong>Why / {story.standing}</strong>
            <p>{hit.why}</p>
          </div>
          <p><strong>Other reports</strong> &nbsp;{reports.filter(r => r.id !== lead.id).map(r => r.source).join(' · ')}</p>
        </>}
        {step === 2 && <>
          <div className="check-demo-pair">
            {pair.map(link => (
              <div key={link.from}>
                <h2>{link.from} / {reports.find(report => report.id === link.from)?.source}</h2>
                <blockquote className="typed">“{link.quote}”</blockquote>
              </div>
            ))}
          </div>
          <div className="check-demo-reason">
            <strong>Sheet / {lead.id} / {story.standing}</strong>
            <p>Ask {lead.source} how the correspondent knows. Open Sheet for what to check next.</p>
          </div>
        </>}
      </section>
      {step > 0 && <footer className="guide-actions">
        <button type="button" className="guide-back" onClick={() => show(step - 1)}>Back</button>
        <button type="button" className="guide-primary"
          onClick={step === steps.length - 1 ? onExit : () => show(step + 1)}>{current.action}</button>
      </footer>}
    </article>
  )
}
