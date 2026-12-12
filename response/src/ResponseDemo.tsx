import { useEffect, useRef, useState } from 'react'
import { start, total } from './desk'
import { exercise } from './exercise'
import { rank, titleOf } from './files'
import { impacts } from './records'
import { assess } from './rules'
import { template } from './warning'
import './response-demo.css'

// Rehearse against a fresh copy of the exercise without touching the analyst's desk.
function comparison() {
  const { files } = start(exercise)
  const largest = rank(files, true)[0]
  const first = rank(files)[0]
  return { files, largest, first, decision: assess(first.reports) }
}

type Step = 1 | 2 | 3

export function ResponseDemo({ onExit }: { onExit: () => void }) {
  const [{ files, largest, first, decision }] = useState(comparison)
  const [step, setStep] = useState<Step>(1)
  const [hint, setHint] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [step])

  function show(next: Step) {
    setHint('')
    setStep(next)
  }

  const title = step === 1 ? 'Which file would you review first?'
    : step === 2 ? 'Which report raises the urgency?'
    : 'Check the staff warning'
  const intro = step === 1
    ? `Northbridge grouped ${total(files)} fictional reports into ${files.length} files using sender, host and wording.`
    : step === 2
      ? `Select the payroll report that makes ${first.id} more urgent than ${largest.id}, the most reported file.`
      : `${decision.report.id} says a staff member entered bank details, so the desk marks ${first.id} ${decision.level}.`

  return (
    <article className="guide response-demo">
      <header className="guide-heading">
        <p className="guide-kicker">Response / Step {step} of 3</p>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        <p>{intro}</p>
      </header>

      <section className="guide-evidence" aria-label={step === 1 ? 'Compare files' : step === 2 ? 'Compare reports' : 'Warning draft'}>
        {step !== 3 && (
          <div className="rd-options">
            {step === 1 ? [largest, first].map(file => {
              const cause = assess(file.reports)
              return (
                <button key={file.id} type="button" className="rd-choice"
                  onClick={() => file.id === first.id ? show(2) : setHint('The count shows how far a notice spread. Look for a report of shared details.')}>
                  <span className="rd-line">
                    <b className="typed">{file.id}</b>
                    <span><b className="rd-count">{file.reports.length}</b> reports</span>
                  </span>
                  <strong>{titleOf(file)}</strong>
                  <span className="rd-reason"><b>{cause.level}</b> · {cause.text}</span>
                  <span className="rd-select">Review {file.id}</span>
                </button>
              )
            }) : first.reports.map(report => (
              <button key={report.id} type="button" className="rd-choice"
                onClick={() => report.id === decision.report.id ? show(3) : setHint('This report mentions bank details. The other staff member says they entered them.')}>
                <span className="rd-line">
                  <b className="typed">{report.id}</b>
                  <span>{report.channel}</span>
                </span>
                <span className="typed">“{report.text}”</span>
                <strong>{impacts[report.impact]}</strong>
                <span className="rd-select">Choose {report.id}</span>
              </button>
            ))}
            <p className="rd-feedback" role="status">{hint}</p>
          </div>
        )}

        {step === 3 && (
          <>
            <div className="rd-draft">
              <div className="rd-line">
                <strong>Draft for review</strong>
                <span className="typed">{first.reports.map(report => report.id).join(' / ')}</span>
              </div>
              <p>{template(first)}</p>
            </div>
            <p className="rd-next">On the full desk, choose <strong>Review first</strong>, then <strong>Staff warning</strong>. Approval stays local. Nothing is sent.</p>
          </>
        )}
      </section>

      {step > 1 && (
        <footer className="guide-actions">
          <button type="button" className="guide-back" onClick={() => show(step === 3 ? 2 : 1)}>Back</button>
          {step === 3 && <button type="button" className="guide-primary" onClick={onExit}>Open Response</button>}
        </footer>
      )}
    </article>
  )
}
