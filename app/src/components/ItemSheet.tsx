import { matchClaims } from '../engine/assess'
import { dtg, RELIABILITY_WORDS, TYPE_WORDS } from '../engine/dtg'
import { extractReferences } from '../engine/references'
import type { Echo } from '../state/useEcho'
import { IdLink } from './common'

// Thin working version. COD-A owns this file (issue #4): replace the contents, keep the props.

/** The item's text with every recorded reference underlined and linked to the item it points at. */
function Verbatim({ text, marks, onSelect }: { text: string; marks: { match: string; to: string }[]; onSelect: (id: string) => void }) {
  const found = marks.map((m) => ({ ...m, at: text.indexOf(m.match) })).filter((m) => m.at >= 0).sort((a, b) => a.at - b.at)
  const out: React.ReactNode[] = []
  let pos = 0
  for (const m of found) {
    if (m.at < pos) continue
    out.push(text.slice(pos, m.at))
    out.push(
      <button key={m.at} type="button" className="link" title={`Opens ${m.to}`} onClick={() => onSelect(m.to)}>
        {m.match}
      </button>,
    )
    pos = m.at + m.match.length
  }
  out.push(text.slice(pos))
  return <p className="typed max-w-[72ch] whitespace-pre-wrap">{out}</p>
}

export function ItemSheet({ echo, itemId, onSelect }: { echo: Echo; itemId?: string; onSelect: (id: string) => void }) {
  const { derived, assessment } = echo.current
  const item = derived.items.find((i) => i.id === itemId)
  if (!item) return <p className="typed p-4">No item selected. Select a line in the inbox.</p>

  const links = extractReferences(derived.items)
  const outgoing = links.filter((l) => l.from === item.id)
  const incoming = links.filter((l) => l.to === item.id)
  const possible = assessment.findings.flatMap((f) => f.unresolved).filter((l) => l.from === item.id || l.to === item.id)
  const suggestions = matchClaims(item, echo.caseFile.claims)
  const excluded = derived.exclusions[item.id]
  const marks = outgoing.flatMap((l) => l.matches.map((match) => ({ match, to: l.to })))

  return (
    <article className="p-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="typed text-count font-bold">{item.id}</h2>
        <span className="typed">{dtg(item.time)}</span>
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-y border-ink py-2">
        <dt className="label pt-1">Type</dt>
        <dd className="typed">{TYPE_WORDS[item.type]}{item.added ? ', added during this session' : ''}</dd>
        <dt className="label pt-1">Source</dt>
        <dd className="typed">{item.source.name}</dd>
        <dt className="label pt-1">Source reliability</dt>
        <dd className="typed">
          {item.source.reliability}, {RELIABILITY_WORDS[item.source.reliability]}
        </dd>
        {item.url && (
          <>
            <dt className="label pt-1">Address</dt>
            <dd className="typed">{item.url}</dd>
          </>
        )}
      </dl>

      <div className="label mt-3">Original text</div>
      <Verbatim text={item.text} marks={marks} onSelect={onSelect} />

      <div className="label mt-3">Recorded references</div>
      {outgoing.length === 0 && <p className="typed">[no reference given]</p>}
      <ul>
        {outgoing.map((l) => (
          <li key={l.id}>
            <span className="typed">
              {l.relation} <IdLink id={l.to} onSelect={onSelect} />
            </span>
            . {l.reason}
          </li>
        ))}
      </ul>
      {incoming.length > 0 && (
        <p className="mt-1">
          Referred to by{' '}
          {incoming.map((l, n) => (
            <span key={l.id}>
              {n > 0 && ' '}
              <IdLink id={l.from} onSelect={onSelect} />
            </span>
          ))}
          .
        </p>
      )}

      {(suggestions.length > 0 || possible.length > 0) && (
        <div className="machine mt-3 border border-dashed border-machine p-2">
          <div className="stamp">Machine suggestions</div>
          {suggestions.map((s) => {
            const claim = echo.caseFile.claims.find((c) => c.id === s.claimId)!
            return (
              <p key={s.claimId}>
                {s.stance === 'for' ? 'Mentions' : 'Does not support'} “{claim.short}”. Matched words: “{s.matched}”.
              </p>
            )
          })}
          {possible.map((l) => (
            <p key={l.id}>
              Possible link between <IdLink id={l.from} onSelect={onSelect} /> and <IdLink id={l.to} onSelect={onSelect} />. {l.reason}
            </p>
          ))}
        </div>
      )}

      <div className="no-print mt-4 flex items-center gap-3">
        {excluded ? (
          <>
            <button type="button" className="btn" onClick={() => echo.act({ kind: 'restore', itemId: item.id })}>
              Restore
            </button>
            <span className="pencil">
              Excluded {excluded.initials} {dtg(excluded.at)}. The item stays on file.
            </span>
          </>
        ) : (
          <button type="button" className="btn" onClick={() => echo.act({ kind: 'exclude', itemId: item.id })}>
            Exclude from assessment
          </button>
        )}
      </div>
    </article>
  )
}
