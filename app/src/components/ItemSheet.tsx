import { useMemo, type ReactNode } from 'react'
import { reviewFields } from '../case'
import { isFirstHand, matchClaims } from '../engine/assess'
import { dtg, RELIABILITY_WORDS, TYPE_WORDS } from '../engine/dtg'
import { extractReferences } from '../engine/references'
import type { Link } from '../engine/types'
import type { Echo } from '../state/useEcho'

interface ItemProps {
  echo: Echo
  itemId?: string
  onSelect: (id: string) => void
}

// A named outlet can also appear inside a longer citation. Preserve the original
// text and link the longest matching span once. Never open external addresses.
function recordText(text: string, links: Link[], select: ItemProps['onSelect']) {
  const spans: { start: number; end: number; id: string }[] = []
  for (const link of links) {
    for (const phrase of link.matches) {
      if (!phrase) continue
      for (let start = text.indexOf(phrase); start >= 0; start = text.indexOf(phrase, start + phrase.length)) {
        spans.push({ start, end: start + phrase.length, id: link.to })
      }
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end)
  const content: ReactNode[] = []
  let cursor = 0
  for (const { start, end, id } of spans) {
    if (start < cursor) continue
    const words = text.slice(start, end)
    content.push(text.slice(cursor, start),
      <button key={start} type="button" className="link" aria-label={words + ', open ' + id}
        title={'Open ' + id} onClick={() => select(id)}>{words}</button>)
    cursor = end
  }
  return [...content, text.slice(cursor)]
}

export function ItemSheet({ echo, itemId, onSelect }: ItemProps) {
  const { items, exclusions, excluded } = echo.current.derived
  const { findings } = echo.current.assessment
  const links = useMemo(() => extractReferences(items), [items])
  const item = items.find(i => i.id === itemId)
  if (!item || !itemId) {
    return <p className="box p-4" role="status">Select a record in the inbox to read its source and references.</p>
  }

  const outgoing = links.filter(l => l.from === itemId)
  const incoming = links.filter(l => l.to === itemId)
  const possible = [...new Map(findings.flatMap(f => f.unresolved)
    .filter(l => l.from === itemId || l.to === itemId).map(l => [l.id, l])).values()]
  const matches = matchClaims(item, echo.caseFile.claims)
  const reviews = item.review === undefined ? [] : reviewFields(echo.caseFile, item)
  const held = reviews.length > 0 && reviews.every(({ choice }) => choice.value === 'unverified')
  const exclusion = exclusions[itemId]
  const circular = outgoing.filter(l => l.circular)
  const dependent = findings.some(f => f.dependOnExcluded.includes(itemId))
  const ref = (id: string) => (
    <button className="link" type="button" onClick={() => onSelect(id)}>{id}</button>
  )

  return (
    <article className="registry-sheet box" aria-label={'Record ' + itemId} key={itemId}>
      <header className="registry-bar">
        <h2 className="typed"><strong className={exclusion ? 'struck' : ''}>{item.id}</strong> / {TYPE_WORDS[item.type]}</h2>
        <time className="typed" dateTime={item.time || undefined}>{dtg(item.time)}</time>
      </header>
      <dl className="source-fields">
        <div><dt className="label">Source</dt><dd className="typed">{item.source.name}</dd></div>
        <div><dt className="label">Source reliability</dt><dd className="typed">{item.source.reliability !== 'unknown' && item.source.reliability + ', '}{RELIABILITY_WORDS[item.source.reliability]}</dd></div>
      </dl>
      {echo.custom && <label className="no-print flex items-start gap-2">
        <input type="checkbox" className="mt-1" checked={isFirstHand(item)}
          onChange={event => echo.act({ kind: 'first-hand', itemId, value: event.target.checked })} />
        <span>First-hand record <span className="label block">The source directly observed this. Review each matched claim below.</span></span>
      </label>}
      <div className="registry-bar">
        <p className={exclusion || dependent ? 'pencil' : 'label'} role="status">{exclusion
          ? 'Excluded by ' + exclusion.initials + ' / ' + dtg(exclusion.at)
          : held ? 'On file. No verified claim in this record.'
          : dependent ? 'This report depends on an excluded source.' : 'Included in assessment'}</p>
        <button type="button" className="btn" onClick={() => echo.act({ kind: exclusion ? 'restore' : 'exclude', itemId })}>
          {exclusion ? 'Restore' : 'Exclude from assessment'}
        </button>
      </div>
      {circular.length > 0 && (
        <p className="reference-loop">
          <strong>Circular reporting.</strong> {circular.map((link, i) => (
            <span key={link.id}>{i > 0 && ', '}{ref(link.to)}</span>
          ))} {circular.length === 1 ? 'leads' : 'lead'} back to {item.id}. This chain adds no independent confirmation.
        </p>
      )}
      <section className="registry-section">
        <h3 className="label">Original record</h3>
        <p className="typed record-text">{recordText(item.text, outgoing, onSelect)}</p>
        {item.url && <p className="label">Filed address / {item.url}</p>}
      </section>
      {reviews.length > 0 && (
        <section className="registry-section">
          <h3 className="heading">Analyst review</h3>
          <p id="item-review-help" className="label no-print">
            Changes are saved immediately. Use Undo in the analyst log to reverse a decision.
            {exclusion && ' This record stays excluded until you restore it.'}
          </p>
          {reviews.map(({ claim, options, choice }) => (
            <div className="registry-bar" key={claim.id}>
              <p className="pencil" aria-live="polite">{claim.short} / {choice.label}
                {choice.value === 'unverified' && ' (held out of findings)'}
              </p>
              <select className="btn btn-small no-print" value={choice.value}
                aria-label={'Review ' + claim.short + ' for ' + itemId} aria-describedby="item-review-help"
                onChange={event => {
                  const option = options.find(o => o.value === event.target.value)
                  if (!option || option.value === choice.value) return
                  echo.act({
                    kind: 'review', itemId, claimId: claim.id, claimShort: claim.short,
                    decision: option.value, label: option.label,
                  })
                }}>
                {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          ))}
        </section>
      )}
      <section className="registry-section">
        <h3 className="heading">Recorded references</h3>
        {outgoing.length === 0 && <p className="typed">[no explicit reference found]</p>}
        {outgoing.map(l => (
          <div key={l.id} className="reference-row">
            <strong className="typed">{ref(l.to)}</strong>
            <p>{l.reason}{excluded.has(l.to) && <span className="pencil"> Excluded.</span>}</p>
          </div>
        ))}
        {incoming.length > 0 && (
          <details className="reference-index">
            <summary>Referenced by {incoming.length} {incoming.length === 1 ? 'item' : 'items'}</summary>
            <ul className="typed">{incoming.map(l => <li key={l.id}>{ref(l.from)}</li>)}</ul>
          </details>
        )}
      </section>
      {(matches.length > 0 || possible.length > 0) && (
        <section className="registry-section suggested-links">
          <h3 className="stamp">Machine suggestions</h3>
          {matches.map(m => <p key={m.claimId}>
            {echo.caseFile.claims.find(c => c.id === m.claimId)?.short}
            {' / '}{m.stance === 'against' ? 'possible counterevidence' : 'possible mention'} (“{m.matched}”)
          </p>)}
          {possible.map(l => <p key={l.id}>Possible link with {ref(l.from === itemId ? l.to : l.from)}. {l.reason}</p>)}
        </section>
      )}
    </article>
  )
}
