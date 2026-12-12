import type { Level } from '../engine/types.ts'
import { CAUTION_WORDS } from '../engine/types.ts'
import { CAVEAT, type Story } from '../engine/analyse.ts'
import { resultFor, type Decision, type Verification } from '../engine/decision.ts'
import { WebResult } from './WebResult.tsx'
import { dtg } from '../engine/dtg.ts'
import type { Check } from '../state/useCheck.ts'
import { Box, Cited, Count, Refs, type OnRef } from './common.tsx'
import { cap } from '../lib/text.ts'

const LEVELS: Level[] = ['low', 'moderate', 'high']

export function StandingBox({ check, story, before, decision, onRef }: { check: Check; story?: Story & { modelReasons?: string[]; handlingLowered?: boolean }; before?: Story; decision?: Decision; onRef: OnRef }) {
  const id = story?.reports[0]?.report.id
  const conf = id ? check.current.derived.confidence[id] : undefined
  const confBefore = id ? check.previous?.derived.confidence[id] : undefined
  const confChanged = check.previous && confBefore?.level !== conf?.level
  const all = check.current.story.trace.counts
  const allBefore = check.previous?.story.trace.counts
  const s = story
  const b = before
  const a = s?.reports[0]
  const standingChanged = s && b && b.standing !== s.standing

  return (
    <Box label={a ? `Standing of ${a.report.id}, this report alone` : 'Standing'}>
      {!s || !a ? (
        <p className="typed">[no report selected]</p>
      ) : (
        <>
          {a.excluded && <p className="pencil">This report is excluded from the check, so it's left out of the counts across reports, but we still show its own reading here for reference.</p>}
          <p className="heading">
            {standingChanged && <span className="struck mr-2 font-normal">{b.standing}</span>}
            {s.standing}
          </p>
          <p className={`mt-1 font-medium ${s.handlingLowered ? 'machine' : ''}`}>{s.handling}</p>
          <p className="label mt-1">{CAVEAT}</p>
          <div className="mt-2 flex border-y border-ink py-1">
            <Count label="Claims" now={s.counts.claims} before={b?.counts.claims} />
            <Count label="Named first-hand" now={s.counts.named} before={b?.counts.named} />
            <Count label="Anonymous or none" now={s.counts.anonOrNone} before={b?.counts.anonOrNone} />
          </div>
          <div className="label mt-2">Reasons</div>
          <ul className="label list-disc pl-4">
            {s.reasons.map((r, n) => (
              <li key={n}>
                <Cited text={r.text} onRef={onRef} />
                <Refs refs={r.refs} onRef={onRef} />
              </li>
            ))}
          </ul>
          {s.modelReasons && s.modelReasons.length > 0 && (
            <div className="machine-box mt-2 px-2 py-1">
              <div className="label">Suggested by the model, from a web search</div>
              {s.modelReasons.map((r, n) => (
                <p key={n} className="label">
                  {r}
                </p>
              ))}
            </div>
          )}
        </>
      )}
      <div className="mt-2 border-t-2 border-double border-ink pt-1">
        <div className="label">Across all {all.reports} included report{all.reports === 1 ? '' : 's'}</div>
        <p className="typed">
          {allBefore && allBefore.reports !== all.reports && <span className="struck mr-1">{allBefore.reports}</span>}
          {all.reports} report{all.reports === 1 ? '' : 's'}, {allBefore && allBefore.tracedOrigins !== all.tracedOrigins && <span className="struck mr-1">{allBefore.tracedOrigins}</span>}
          {all.tracedOrigins} traced origin{all.tracedOrigins === 1 ? '' : 's'} and {allBefore && allBefore.unresolvedLinks !== all.unresolvedLinks && <span className="struck mr-1">{allBefore.unresolvedLinks}</span>}
          {all.unresolvedLinks} unresolved link{all.unresolvedLinks === 1 ? '' : 's'}, and the Trace tab shows how they connect.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-ink pt-2">
        <span className="label flex-1">Analyst confidence{id ? ` in ${id}` : ''}</span>
        {LEVELS.map((l) => (
          <button key={l} type="button" className="btn btn-small" aria-pressed={conf?.level === l} disabled={!id} onClick={() => id && check.act({ kind: 'confidence', level: l, reportId: id })}>
            {cap(l)}
          </button>
        ))}
      </div>
      <p className="mt-1">
        {confChanged && confBefore && <span className="struck mr-2">{cap(confBefore.level)}</span>}
        {conf ? (
          <span className="pencil">
            {cap(conf.level)}. Set by {conf.initials} {dtg(conf.at)}.
          </span>
        ) : (
          <span className="typed">[not set by the analyst]</span>
        )}
      </p>
      {decision && (
        <div className="mt-2 border-t border-ink pt-2">
          <div className="label">Decision for the press officer</div>
          <p className={`heading ${decision.outcome === 'rebut' ? 'machine' : ''}`}>{decision.words}</p>
          <p>{decision.reason}</p>
        </div>
      )}
    </Box>
  )
}

export function SourcesBox({ story, verification, onRef }: { story?: Story; verification?: Verification; onRef: OnRef }) {
  if (!story) return null
  const { first, second, groups } = story
  return (
    <Box label={`Named sources in ${story.reports[0]?.report.id}`}>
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
    <Box label={`Cautions on ${story.reports[0]?.report.id}`}>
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
    <Box label={`What to check next on ${story.reports[0]?.report.id}`}>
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
