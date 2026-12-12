import { useEffect, useRef, useState } from 'react'
import { presetItems } from '../case'
import type { Echo } from '../state/useEcho'
import './registry-demo.css'

/** File the same records and run the same analysis as Trace, in a private practice case. */
export function RegistryDemo({ echo, onExit }: { echo: Echo; onExit: () => void }) {
  const { assessment, derived, signature } = echo.current
  const [opening] = useState(() => signature)
  const heading = useRef<HTMLHeadingElement>(null)
  const claim = assessment.findings.find(f => f.claimId === 'C1')!
  const article = derived.items.find(i => i.id === 'E-001')!
  const copies = claim.origins.find(o => o.id === article.id)!.copies.length
  const statement = derived.items.find(i => i.id === 'E-025')
  const last = [...echo.entries].reverse().find(e => e.act.kind === 'add' && !derived.undone.has(e.id))
  const step = statement ? 3 : last ? 2 : 1
  const source = statement ?? article

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [step])

  function advance() {
    if (step === 3) return onExit()
    const preset = echo.caseFile.presets.find(p => step === 1 ? p.id === 'copies' : p.fixedId === 'E-025')!
    const items = presetItems(echo.caseFile, preset, derived.items, new Date(), echo.issued)
    echo.act({ kind: 'add', items, label: preset.logLabel })
  }

  return (
    <article className="guide">
      <header className="guide-heading">
        <p className="guide-kicker">Registry / Step {step} of 3</p>
        <h1 ref={heading} tabIndex={-1}>
          {step === 1 ? 'Trace the breach report' : step === 2 ? 'Check what the copies changed' : 'Read the revised advice'}
        </h1>
        <p>{step === 1
          ? 'Start in Trace. Of the 24 records, 22 mention a possible breach. Add ten copies to see whether they give you another source.'
          : step === 2
            ? 'The ten copies all lead back to the same article. Now file a statement from Northbridge about the replacement messages.'
            : 'Northbridge says it never authorised a replacement portal. That changes the warning, while the original breach remains unverified.'}</p>
      </header>
      <section className="guide-evidence" aria-label="Case evidence">
        <div className="registry-practice">
          <div className="practice-slip">
            <div className="practice-source"><strong>{source.id}</strong><span>{source.source.name}</span></div>
            <p>{source.text.split('\n\n')[statement ? 1 : 0]}</p>
            <span className="practice-detail">{statement ? 'Official statement' : copies + ' copies of this report'}</span>
          </div>
          {statement ? (
            <div className="practice-advice">
              <h2>Suggested action</h2>
              <p>{assessment.judgement}</p>
              <span>This practice record stays in the demo. Open Registry to work on your own case and check the sources behind its brief.</span>
            </div>
          ) : (
            <div>
              <dl className="practice-counts">
                <div><dt>Mentions</dt><dd>{claim.mentions.length}</dd></div>
                <div><dt>Traced origins</dt><dd>{claim.tracedOrigins}</dd></div>
                <div><dt>Unresolved</dt><dd>{claim.unresolvedLinks}</dd></div>
              </dl>
              <p className="practice-note">{step === 2 && signature === opening
                ? 'The brief is unchanged. E-022 still has no reference we can verify.'
                : 'One email, E-022, uses similar words but gives no reference. We keep its link unresolved.'}</p>
            </div>
          )}
        </div>
      </section>
      <footer className="guide-actions">
        {last && <button type="button" className="guide-back" onClick={() => echo.act({ kind: 'undo', target: last.id })}>Back</button>}
        <button type="button" className="guide-primary" onClick={advance}>
          {step === 1 ? 'Add 10 copies' : step === 2 ? 'Add record E-025' : 'Open Registry'}
        </button>
      </footer>
    </article>
  )
}
