import { useMemo, type ReactNode } from 'react'
import { reviewFields } from '../case'
import { isFirstHand, matchClaims } from '../engine/assess'
import { dtg, RELIABILITY_WORDS, TYPE_WORDS } from '../engine/dtg'
import { extractReferences } from '../engine/references'
import type { Item, Link } from '../engine/types'
import { informationGrades, validGrade, type RecordGrade } from '../state/grades'
import type { Echo } from '../state/useEcho'
import { messageHeading } from './messageHeading'
import './item-sheet.css'

const icons = {
  article: 'M3 5h15v14H5a2 2 0 0 1-2-2z M18 9h3v8a2 2 0 0 1-2 2h-1 M6 9h9 M6 12h3v4H6z M12 12h3 M12 16h3',
  email: 'M3 5h18v14H3z M3 6l9 7 9-7',
  social: 'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',
  internal: 'M5 3h10l4 4v14H5z M14 3v6h5 M9 13h6 M9 17h6',
  statement: 'M3 9h5l12-5v16L8 15H3z M8 9v6 M5 15l2 6h3l-2-6',
  unknown: 'M5 3h10l4 4v14H5z M14 3v6h5',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  grade: 'M12 3l2.8 5.9 6.7 1-4.8 4.6 1.1 6.5-5.8-3.1L6.2 21l1.1-6.5-4.8-4.6 6.7-1z',
  exclude: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12h8',
  restore: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6',
  chevron: 'M9 5l7 7-7 7',
}

function Icon({ name, label }: { name: keyof typeof icons; label?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined}
      aria-label={label} aria-hidden={!label} className={'item-icon item-' + name}>
      {label && <title>{label}</title>}
      <path d={icons[name]} />
    </svg>
  )
}

const messageDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
})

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

// Raw mail and unheaded reports retain the full text in messageHeading.
// Move only the line shown as the title, keeping every other header and line.
function remainingLines(text: string, title: string) {
  const lines = text.split(/\r?\n/)
  const index = lines.findIndex(line => line.trim() === title || line.trim().replace(/^subject:\s*/i, '') === title)
  if (index === -1) return text
  lines.splice(index, 1)
  return lines.join('\n')
}

function Grading({ echo, item }: { echo: Echo; item: Item }) {
  const grade = echo.current.derived.grades.get(item.id)
  const action = grade ? 'Change grades' : 'Grade this record'
  return (
    <details className="item-grading no-print">
      <summary title={action}>
        <Icon name="grade" />{action}
      </summary>
      <p className="mt-2">
        Source reliability {item.source.reliability !== 'unknown' && item.source.reliability + ', '}{RELIABILITY_WORDS[item.source.reliability]}
        {grade && <span className="pencil block">Information credibility {grade.information}, {informationGrades[grade.information]}</span>}
      </p>
      <form className="mt-2 grid gap-2" key={item.source.reliability + (grade?.information ?? '')}
        onSubmit={event => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          const next = {
            reliability: String(data.get('source')),
            information: Number(data.get('information')),
          } as RecordGrade
          if (!validGrade(next)) return
          if (grade?.reliability !== next.reliability || grade.information !== next.information) {
            echo.act({ kind: 'grade', itemId: item.id, ...next })
          }
          const details = form.closest('details')
          if (details) {
            details.open = false
            details.querySelector('summary')?.focus()
          }
        }}>
        <p className="label">Grade the source separately from what it says. A grade alone cannot verify a claim. You can undo it in the analyst log.</p>
        <label className="field">
          <span>Source reliability</span>
          <select name="source" aria-label="Source reliability" required defaultValue={item.source.reliability === 'unknown' ? '' : item.source.reliability}>
            <option value="" disabled>Choose a source grade</option>
            {Object.entries(RELIABILITY_WORDS).filter(([code]) => code !== 'unknown')
              .map(([code, words]) => <option key={code} value={code}>{code}, {words}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Information credibility</span>
          <select name="information" aria-label="Information credibility" required defaultValue={grade?.information ?? ''}>
            <option value="" disabled>Choose an information grade</option>
            {Object.entries(informationGrades).map(([code, words]) => <option key={code} value={code}>{code}, {words}</option>)}
          </select>
        </label>
        <button className="btn btn-small btn-primary justify-self-start" type="submit">Save grades</button>
      </form>
    </details>
  )
}

export function ItemSheet({ echo, itemId, onSelect }: ItemProps) {
  const { items, exclusions, excluded } = echo.current.derived
  const { findings } = echo.current.assessment
  const links = useMemo(() => extractReferences(items), [items])
  const item = items.find(i => i.id === itemId)
  if (!item || !itemId) {
    return <p className="registry-sheet" role="status">Select a record in the inbox to read its source and references.</p>
  }

  const outgoing = links.filter(l => l.from === itemId)
  const incoming = links.filter(l => l.to === itemId)
  const possible = [...new Map(findings.flatMap(f => f.unresolved)
    .filter(l => l.from === itemId || l.to === itemId).map(l => [l.id, l])).values()]
  const matches = matchClaims(item, echo.caseFile.claims)
  const reviews = item.review === undefined ? [] : reviewFields(echo.caseFile, item)
  const held = echo.current.derived.unverified.has(itemId)
  const exclusion = exclusions[itemId]
  const { sender, subject, body } = messageHeading(item)
  const message = body === item.text ? remainingLines(body, subject) : body
  const circular = outgoing.some(l => l.circular)
  const dependent = findings.some(f => f.dependOnExcluded.includes(itemId))
  const ref = (id: string) => (
    <button className="link" type="button" onClick={() => onSelect(id)}>{id}</button>
  )

  return (
    <article className="registry-sheet item-sheet" aria-label={'Record ' + itemId} key={itemId}>
      <header>
        <h2 className="item-subject">{recordText(subject, outgoing, onSelect)}</h2>
        <div className="item-byline">
          <span>From <strong>{recordText(sender, outgoing, onSelect)}</strong></span>
          <time dateTime={item.time || undefined} title={dtg(item.time)}>
            {item.time ? messageDate.format(new Date(item.time)) + ' UTC' : 'Undated'}
          </time>
          <span className="item-id"><Icon name={item.type} label={TYPE_WORDS[item.type]} />
            <span className={exclusion ? 'struck' : ''}>{item.id}</span>
          </span>
        </div>
      </header>
      {message && <p className="typed record-text">{recordText(message, outgoing, onSelect)}</p>}
      {item.url && <p className="item-address"><Icon name="link" label="Filed address" />{item.url}</p>}

      <details className="item-references">
        <summary>
          <Icon name="chevron" /><span>Recorded references ({outgoing.length})</span>
          {circular && <strong className="item-warning">Circular reporting</strong>}
        </summary>
        {outgoing.length === 0 && <p>No explicit reference found.</p>}
        {outgoing.map(l => (
          <div key={l.id} className="reference-row">
            <strong>{ref(l.to)}</strong>
            <div>
              <blockquote className="typed">“{l.quote}”</blockquote>
              <p>{l.reason}{excluded.has(l.to) && <span className="pencil"> Excluded.</span>}</p>
            </div>
          </div>
        ))}
        {incoming.length > 0 && (
          <details className="reference-index">
            <summary>Referenced by {incoming.length} {incoming.length === 1 ? 'item' : 'items'}</summary>
            <ul>{incoming.map(l => <li key={l.id}>{ref(l.from)}</li>)}</ul>
          </details>
        )}
      </details>

      <div className="item-actions">
        <Grading echo={echo} item={item} />
        <button type="button" title={exclusion ? 'Restore' : 'Exclude from assessment'}
          onClick={() => echo.act({ kind: exclusion ? 'restore' : 'exclude', itemId })}>
          <Icon name={exclusion ? 'restore' : 'exclude'} />
          {exclusion ? 'Restore' : 'Exclude from assessment'}
        </button>
      </div>
      {echo.custom && <label className="no-print flex items-start gap-2">
        <input type="checkbox" className="mt-1" checked={isFirstHand(item)}
          onChange={event => echo.act({ kind: 'first-hand', itemId, value: event.target.checked })} />
        <span>First-hand record <span className="label block">The source directly observed this. Review each matched claim below.</span></span>
      </label>}
      <div className="registry-bar">
        <p className={exclusion || dependent ? 'pencil' : 'label'} role="status">{exclusion
          ? 'Excluded by ' + exclusion.initials + ' / ' + dtg(exclusion.at)
          : held && !reviews.length ? 'Unverified. This record matches none of the current claims.'
          : held ? 'On file. No verified claim in this record.'
          : dependent ? 'This report depends on an excluded source.' : 'Included in assessment'}</p>
      </div>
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
              <select className="item-review-select no-print" value={choice.value}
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
      {(matches.length > 0 || possible.length > 0) && (
        <details className="item-suggestions machine">
          <summary><Icon name="chevron" />Machine suggestions</summary>
          {matches.map(m => <p key={m.claimId}>
            {echo.caseFile.claims.find(c => c.id === m.claimId)?.short}
            {' / '}{m.stance === 'against' ? 'possible counterevidence' : 'possible mention'} (“{m.matched}”)
          </p>)}
          {possible.map(l => <p key={l.id}>Possible link with {ref(l.from === itemId ? l.to : l.from)}. {l.reason}</p>)}
        </details>
      )}
    </article>
  )
}
