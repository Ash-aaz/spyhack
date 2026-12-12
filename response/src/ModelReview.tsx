import { useEffect, useRef, useState } from 'react'
import type { Action, Desk } from './desk'
import { linkKey, type CaseFile } from './files'
import { askGemini, reviewInput, type Suggestions } from './model'
import type { Report } from './records'

function Quote({ report, quote }: { report: Report, quote: string }) {
  return (
    <details className="quote">
      <summary><span className="link">{report.id}</span> <span className="typed">“{quote}”</span></summary>
      <p className="typed original" dir="auto">{report.text}</p>
    </details>
  )
}

interface Props {
  file: CaseFile
  desk: Desk
  rules: () => void
  merge: (id: string) => void
  commit: (action: Action) => void
  cached: () => Suggestions | undefined
  remember: (value: Suggestions) => void
}

export function ModelReview({ file, desk, rules, merge, commit, cached, remember }: Props) {
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [advice, setAdvice] = useState<Suggestions | undefined>(cached)
  const count = reviewInput(file, desk.files).records.length
  useEffect(() => () => active.current?.abort(), [])

  function cancel() {
    active.current?.abort()
    active.current = null
    setPending(false)
    setMessage('Review cancelled. The original rules still apply.')
  }

  async function request() {
    if (active.current) return
    const ctl = new AbortController()
    active.current = ctl
    const timeout = window.setTimeout(() => ctl.abort(), 25_000)
    setPending(true)
    setMessage('Checking the reports with Gemini. You can keep using the desk.')
    setAdvice(undefined)
    try {
      const result = await askGemini(file, desk.files, ctl.signal)
      if (ctl.signal.aborted) return
      setAdvice(result)
      remember(result)
      setMessage(result.links.length || result.urgency || result.warning
        ? 'Open each quotation to compare the full report. Nothing has changed yet.'
        : 'No suggestion had a usable quotation for this file. The local rules still apply.')
    } catch (error) {
      if (active.current === ctl) {
        const reason = ctl.signal.aborted ? 'The review took more than 25 seconds.'
          : error instanceof Error && error.name === 'ReviewError' ? error.message : 'Gemini could not complete this review.'
        setMessage(reason + ' The local rules still apply.')
      }
    } finally {
      window.clearTimeout(timeout)
      if (active.current === ctl) {
        active.current = null
        setPending(false)
      }
    }
  }

  const urgency = advice?.urgency
  const warning = advice?.warning
  function reject(kind: 'urgency' | 'warning') {
    if (!advice) return
    const remaining = { ...advice, [kind]: undefined }
    setAdvice(remaining)
    remember(remaining)
    setMessage('Suggestion dismissed. Your file is unchanged.')
  }

  return (
    <article className="content ai-review">
      <h2>Optional AI review for {file.id}</h2>
      <p>Response uses local rules until you ask for a review. Gemini can suggest links between files and read urgency cues in other languages. Its draft warning still needs your approval.</p>
      <p><strong>Use fictional data only.</strong> Asking Gemini sends the report numbers and full text of {count} reports through our server to Google, identifying the reports in this file. The limit is 80 reports, starting with this file. The separate sender, destination, subject and action fields stay here. Details typed into the report text will be shared.</p>
      <div className="cluster">
        {pending
          ? <button className="btn" onClick={cancel}>Cancel review</button>
          : <button className="btn primary" onClick={request}>{advice ? 'Ask Gemini again' : 'Ask Gemini'}</button>}
        <button className="link" onClick={() => { if (pending) cancel(); rules() }}>Use local rules</button>
      </div>
      <p role="status">{message}</p>
      {urgency && <section>
        <div className="machine grouping">
          <h3>Suggested urgency / {urgency.level}</h3>
          <p>{urgency.reason}</p>
        </div>
        <Quote {...urgency} />
        <div className="cluster">
          <button className="btn" onClick={() => commit({ kind: 'rank', level: urgency.level,
            note: `Accepted the Gemini suggestion from ${urgency.report.id} after review.` })}>
            Set {urgency.level}
          </button>
          <button className="link" onClick={() => reject('urgency')}>Reject urgency</button>
        </div>
      </section>}
      {advice?.links.map(({ here, other, file: target, reason }) =>
        !desk.keptApart.includes(linkKey(file, target)) && <section key={target.id}>
          <div className="machine grouping">
            <h3>Possible link to {target.id}</h3>
            <p>{reason}</p>
          </div>
          <Quote {...here} />
          <Quote {...other} />
          <div className="cluster">
            <button className="btn" onClick={() => merge(target.id)}>Review merge with {target.id}</button>
            <button className="link" onClick={() => commit({ kind: 'keep-apart', fileId: target.id })}>
              Reject link to {target.id}
            </button>
          </div>
        </section>)}
      {warning && <section>
        <div className="machine grouping">
          <h3>Gemini draft warning</h3>
          <p className="original">{warning.text}</p>
        </div>
        <Quote {...warning} />
        <div className="cluster">
          <button className="btn" onClick={() => commit({
            kind: 'adopt', text: warning.text, reportId: warning.report.id, quote: warning.quote,
          })}>{file.draft ? 'Replace current draft' : 'Use this draft'}</button>
          <button className="link" onClick={() => reject('warning')}>Reject draft</button>
        </div>
      </section>}
      {advice && <p className="label">Setting urgency or replacing a draft withdraws any earlier approval. Use Undo last to reverse a saved decision.</p>}
    </article>
  )
}
