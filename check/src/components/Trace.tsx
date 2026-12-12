import type { Link, Report } from '../engine/types.ts'
import type { Check } from '../state/useCheck.ts'
import { Count, RefLink, type OnRef } from './common.tsx'
import { firstWords } from '../lib/text.ts'

/** The grouped independence list: each traced origin as a sheet with its copies beneath. No graph library. */
export function Trace({ check, onRef }: { check: Check; onRef: OnRef }) {
  const { story, derived } = check.current
  const before = check.previous?.story.trace.counts
  const t = story.trace
  const byId = new Map(derived.reports.map((r) => [r.id, r]))
  const excluded = derived.reports.filter((r) => derived.excluded.has(r.id))
  const possible = t.links.filter((l) => l.kind === 'possible')

  if (!derived.reports.length) return <p className="typed p-4">The register is empty, so file a report or load one of the examples to begin.</p>

  return (
    <div className="flex flex-col gap-3 p-3">
      <section className="box px-3 pb-2 pt-2">
        <div className="label">Independence across the included reports</div>
        <div className="mt-1 flex">
          <Count label="Reports" now={t.counts.reports} before={before?.reports} />
          <Count label="Traced origins" now={t.counts.tracedOrigins} before={before?.tracedOrigins} />
          <Count label="Unresolved links" now={t.counts.unresolvedLinks} before={before?.unresolvedLinks} />
        </div>
        <p className="label mt-1">
          A solid ink line means one report refers to another in its own text, for example by giving its address, naming its source or marking itself as a repost. A dashed violet box means two reports only share a run of wording, which doesn't show that one came from the other, so we never merge them on that basis and count it as an unresolved link instead.
        </p>
        {t.counts.reports < 2 && <p className="typed mt-1">Only one report is included, so there's nothing to trace yet, but filing another report on the same story will show whether either refers to the other.</p>}
      </section>

      {t.origins.map((g) => (
        <section key={g.heads.join('+')} className="box px-3 pb-3 pt-2">
          <div className="label">{g.circular ? 'Traced origin: a circle, counted once' : 'Traced origin'}</div>
          {g.heads.map((id) => (
            <Line key={id} r={byId.get(id)} onRef={onRef} bold />
          ))}
          <p className="text-body">{g.reason}</p>
          {g.circular && <p className="typed">[earlier source not established]</p>}
          {g.copies.length > 0 && (
            <ol className="mt-2 flex flex-col gap-2">
              {g.copies.map((c) => (
                <li key={c.reportId} className="border-l border-ink pl-3" style={{ marginLeft: `${(c.depth - 1) * 24}px` }}>
                  <Line r={byId.get(c.reportId)} onRef={onRef} />
                  {c.via && <LinkReason l={c.via} onRef={onRef} />}
                </li>
              ))}
            </ol>
          )}
          <OtherLinks members={[...g.heads, ...g.copies.map((c) => c.reportId)]} shown={g.copies.map((c) => `${c.via?.from}>${c.via?.to}`)} links={t.links} onRef={onRef} />
        </section>
      ))}

      {(t.unresolved.length > 0 || possible.length > 0) && (
        <section className="box px-3 pb-3 pt-2">
          <div className="label">Unresolved</div>
          {t.unresolved.map((u) => (
            <div key={u.reportId} className="mt-1">
              <Line r={byId.get(u.reportId)} onRef={onRef} />
              <p className="text-body">{u.reason}</p>
            </div>
          ))}
          {possible.length > 0 && (
            <ol className="mt-2 flex flex-col gap-2">
              {possible.map((l) => (
                <li key={`${l.from}-${l.to}`} className="machine-box px-2 py-1">
                  <span className="label">Possible link </span>
                  <RefLink r={{ reportId: l.from }} onRef={onRef} /> and <RefLink r={{ reportId: l.to }} onRef={onRef} />
                  <p>{l.reason}</p>
                  <p className="typed">Shared words: "{l.quote}"</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {excluded.length > 0 && (
        <section className="box px-3 pb-3 pt-2">
          <div className="label">Excluded by the analyst</div>
          {excluded.map((r) => (
            <div key={r.id} className="pencil">
              <span className="struck">
                <RefLink r={{ reportId: r.id }} onRef={onRef} /> {r.source}
              </span>{' '}
              left out of every count.
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

function Line({ r, onRef, bold }: { r?: Report; onRef: OnRef; bold?: boolean }) {
  if (!r) return null
  return (
    <div className={`typed ${bold ? 'font-bold' : ''}`}>
      <RefLink r={{ reportId: r.id }} onRef={onRef} /> {r.source} <span className="font-normal">{firstWords(r.text, 7)}</span>
    </div>
  )
}

function LinkReason({ l, onRef }: { l: Link; onRef: OnRef }) {
  return (
    <div className="text-body">
      <span className="label">
        {l.from} {l.relation} {l.to}
        {l.circular ? ', circular' : ''}
      </span>
      <p>{l.reason}</p>
      <p className="typed">
        "{l.quote}" <RefLink r={{ reportId: l.from }} onRef={onRef} />
      </p>
    </div>
  )
}

/** Explicit references inside a group that the indented list does not show, such as the other half of a circle. */
function OtherLinks({ members, shown, links, onRef }: { members: string[]; shown: string[]; links: Link[]; onRef: OnRef }) {
  const rest = links.filter((l) => l.kind === 'explicit' && members.includes(l.from) && members.includes(l.to) && !shown.includes(`${l.from}>${l.to}`))
  if (!rest.length) return null
  return (
    <details className="mt-2">
      <summary className="label cursor-pointer underline underline-offset-2">Other references inside this group ({rest.length})</summary>
      <ol className="mt-1 flex flex-col gap-2">
        {rest.map((l) => (
          <li key={`${l.from}>${l.to}`} className="border-l border-ink pl-3">
            <LinkReason l={l} onRef={onRef} />
          </li>
        ))}
      </ol>
    </details>
  )
}
