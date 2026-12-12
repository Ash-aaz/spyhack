import { CAUTION_WORDS } from '../engine/types.ts'
import type { Story } from '../engine/analyse.ts'
import { resultFor, type Verification } from '../engine/decision.ts'
import { WebResult } from './WebResult.tsx'
import { dtg } from '../engine/dtg.ts'
import type { Check } from '../state/useCheck.ts'
import { Box, Cited, Refs, type OnRef } from './common.tsx'

export function SourcesBox({ story, verification, onRef }: { story?: Story; verification?: Verification; onRef: OnRef }) {
  if (!story) return null
  const { first, second, groups } = story
  return (
    <Box label="Named sources">
      <div className="label">First-hand, in {groups.length} independent group{groups.length === 1 ? '' : 's'}</div>
      {first.length === 0 && <p className="typed">[no named first-hand source]</p>}
      <ul className="flex flex-col gap-1">
        {groups.map((g, n) => (
          <li key={n} className={g.length > 1 ? 'border-l border-ink pl-2' : ''}>
            {g.map((x) => (
              <div key={x.name} className="typed">
                {x.name}
                {x.org && x.org !== x.name && <span className="label">, for {x.org}</span>}
                {x.docs.length > 0 && <span className="label">, {x.docs.join(', ')}</span>}
                <Refs refs={x.supports} onRef={onRef} />
                {resultFor(verification, x.name) && <WebResult r={resultFor(verification, x.name)!} />}
              </div>
            ))}
            {g.length > 1 && <div className="label">Same organisation; counted as one voice.</div>}
          </li>
        ))}
      </ul>
      <div className="label mt-2">Relayed outlets and accounts</div>
      {second.length === 0 && <p className="typed">[none relayed]</p>}
      <ul>
        {second.map((x) => (
          <li key={x.name} className="typed">
            {x.name}
            <Refs refs={x.supports} onRef={onRef} />
          </li>
        ))}
      </ul>
    </Box>
  )
}

export function CautionsBox({ story, onRef }: { story?: Story; onRef: OnRef }) {
  if (!story) return null
  const { cautions } = story
  return (
    <Box label="Cautions">
      {cautions.length === 0 && <p className="typed">[no caution found]</p>}
      <ul className="flex flex-col gap-1">
        {cautions.map((c, n) => (
          <li key={n}>
            <span className="font-medium">{CAUTION_WORDS[c.kind]}</span>, <Cited text={c.reportId} onRef={onRef} />. <Cited text={c.note} onRef={onRef} />
            <div className="typed">
              {c.hits.slice(0, 4).map((h, i) => (
                <span key={i}>
                  {i > 0 && '; '}"{h.quote.length > 90 ? `${h.quote.slice(0, 87)}...` : h.quote}"
                  {h.sentence !== undefined && <Refs refs={[{ reportId: c.reportId, sentence: h.sentence }]} onRef={onRef} />}
                </span>
              ))}
              {c.hits.length > 4 && <span className="label"> and {c.hits.length - 4} more</span>}
            </div>
          </li>
        ))}
      </ul>
    </Box>
  )
}

export function NextBox({ story, onRef }: { story?: Story; onRef: OnRef }) {
  if (!story) return null
  const { next } = story
  return (
    <Box label="What to check next">
      {next.length === 0 && <p className="typed">[nothing to check: no report included]</p>}
      <ol className="list-decimal pl-5">
        {next.map((x, n) => (
          <li key={n}>
            <Cited text={x.text} onRef={onRef} />
            <Refs refs={x.refs} onRef={onRef} />
          </li>
        ))}
      </ol>
    </Box>
  )
}

/** Minute sheet: a dated, initialled line for every analyst action. Nothing is erased. */
export function AnalystLog({ check, onRef }: { check: Check; onRef: OnRef }) {
  const lines = [...check.lines].reverse()
  return (
    <Box label="Analyst log">
      {lines.length === 0 && <p className="pencil">Check opened. No action yet.</p>}
      <ol className="flex flex-col gap-1">
        {lines.map((l) => (
          <li key={l.entry.id} className="pencil flex items-start justify-between gap-2">
            <span>
              <span className="font-typed not-italic">
                {l.entry.initials} {dtg(l.entry.at)}
              </span>{' '}
              <span className={l.undone ? 'line-through' : ''}>
                <Cited text={l.text} onRef={onRef} />
              </span>
            </span>
            {l.canUndo && (
              <button type="button" className="btn btn-small no-print shrink-0 not-italic text-ink" onClick={() => check.act({ kind: 'undo', target: l.entry.id })}>
                Undo
              </button>
            )}
          </li>
        ))}
      </ol>
    </Box>
  )
}
