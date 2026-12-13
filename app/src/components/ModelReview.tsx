import { useState } from 'react'
import { rebuildClaims, serializeCase } from '../case/custom'
import { claimKey, linkKey, validateSuggestions, type ClaimSuggestion, type LinkSuggestion } from '../case/suggestions'
import type { Echo } from '../state/useEcho'
import { IdLink } from './common'

export function ModelReview({ echo, onTrace, onSelect }: { echo: Echo; onTrace: (id: string) => void; onSelect: (id: string) => void }) {
  const { suggestions, requesting } = echo.active
  const { decisions, items } = echo.current.derived
  const [error, setError] = useState('')
  const available = location.protocol !== 'file:'
  if (!available && !suggestions) return null
  const { claims, links } = validateSuggestions(suggestions, items)
  const pendingClaims = claims.filter(c => !decisions.has(claimKey(c)))
  const pendingLinks = links.filter(l => !decisions.has(linkKey(l)))
  const total = pendingClaims.length + pendingLinks.length
  const accept = (claim: ClaimSuggestion) => {
    try {
      const next = [...(serializeCase(echo.caseFile).claims ?? []), { name: claim.name, terms: claim.words }]
      const checked = rebuildClaims(echo.caseFile, next)
      echo.act({ kind: 'claims', question: checked.question, claims: next, suggestion: claimKey(claim) })
      setError('')
      onTrace(checked.claims.at(-1)!.id)
    } catch (err) {
      setError((err instanceof Error ? err.message : 'This claim could not be added.') + ' Use Edit claims to review existing terms.')
    }
  }
  const decide = (link: LinkSuggestion, accepted: boolean) => {
    echo.act({ kind: 'model', key: linkKey(link), label: link.from + ' and ' + link.to, accepted, link })
  }
  return (
    <section className="registry-block registry-model no-print" aria-label="Gemini suggestions">
      <div className="label" role="status">{requesting ? 'Checking for suggestions… Local rules are ready.'
        : suggestions?.notice ?? (suggestions ? 'Gemini · ' + total + ' to review · ' + pendingLinks.length + ' unresolved ' + (pendingLinks.length === 1 ? 'link' : 'links') : 'Optional second look')}</div>
      {!!total && <details open>
        <summary className="machine">Review suggestions</summary>
        <p className="label">Gemini can make mistakes. Check each quotation. Only accepted suggestions affect the trace.</p>
        {error && <p role="alert">{error}</p>}
        {pendingClaims.map(claim => <article key={claimKey(claim)}>
          <strong>Suggested claim · {claim.name}</strong>
          {claim.claim && <p>{claim.claim}</p>}
          <details>
            <summary>{claim.records.length} quoted {claim.records.length === 1 ? 'record' : 'records'}</summary>
            {claim.records.map(m => <p key={m.id}><IdLink id={m.id} onSelect={onSelect} /> · {m.stance === 'against' ? 'Possible disagreement' : 'Mention'}<br />“{m.quote}”</p>)}
          </details>
          <p>Search terms · {claim.words.join(', ')}</p>
          <p className="label">Adding a claim resets evidence reviews, confidence and approval.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-small" type="button" onClick={() => accept(claim)}>Accept claim</button>
            <button className="btn btn-small" type="button" onClick={() => {
              setError('')
              echo.act({ kind: 'model', key: claimKey(claim), accepted: false, label: claim.name })
            }}>Reject claim</button>
          </div>
        </article>)}
        {pendingLinks.map(link => <article key={linkKey(link)}>
          <strong>Suggested link · {link.from} may repeat {link.to}</strong>
          <p><IdLink id={link.from} onSelect={onSelect} /> “{link.quote_from}”</p>
          <p><IdLink id={link.to} onSelect={onSelect} /> “{link.quote_to}”</p>
          {link.reason && <p>{link.reason}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-small" type="button" onClick={() => decide(link, true)}>Accept link</button>
            <button className="btn btn-small" type="button" onClick={() => decide(link, false)}>Reject link</button>
          </div>
        </article>)}
      </details>}
      {available && !requesting && <details>
        <summary>{suggestions ? 'Check updated records' : 'Ask Gemini for suggestions'}</summary>
        <p>Send all {items.length} record texts, IDs and source names to Google’s Gemini via the ECHO server. Use only public or fictional data. The model cannot verify a report.</p>
        <button type="button" className="btn btn-small" onClick={() => { setError(''); echo.requestSuggestions() }}>Send records to Gemini</button>
      </details>}
    </section>
  )
}
