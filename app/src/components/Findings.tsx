import type { Finding, Level } from '../engine/types'
import type { Echo } from '../state/useEcho'
import { dtg } from '../engine/dtg'
import { Box, Cited, IdList } from './common'

const LEVELS: Level[] = ['low', 'moderate', 'high']

/** The recommendation is computed from the case rules. The analyst's brief can differ. */
export function Judgement({ echo, onBrief }: { echo: Echo; onBrief: () => void }) {
  const { current, previous } = echo
  const action = echo.custom ? current.assessment.nextAction : current.assessment.judgement
  const oldAction = echo.custom ? previous?.assessment.nextAction : previous?.assessment.judgement
  const last = echo.entries.at(-1)?.act.kind
  const state = echo.pendingEdit ? 'Resume edit'
    : current.review.required ? 'Review edits'
    : last === 'add' && previous ? (current.signature === previous.signature ? 'Brief unchanged' : 'Brief changed')
    : current.approved ? 'Approved brief' : 'Review brief'
  return (
    <section className="box px-3 py-2" aria-label="Suggested action" aria-live="polite" aria-atomic="true">
      <div className="label flex items-baseline justify-between gap-2">
        <span className="stamp">Suggested action</span>
        <button type="button" className="link" onClick={onBrief}>{state}</button>
      </div>
      {oldAction && oldAction !== action && <p className="label struck mt-1">{oldAction}</p>}
      <p className="mt-1 font-semibold">{action}</p>
    </section>
  )
}

/** A count with the strike-and-retype change mark. */
function Count({ label, now, before }: { label: string; now: number; before?: number }) {
  const changed = before !== undefined && before !== now
  return (
    <div className="flex-1 border-l border-ink px-2 first:border-l-0 first:pl-0">
      <div className="label">{label}</div>
      <div className="font-typed text-count font-bold">
        {changed && <span className="struck mr-2 font-normal">{before}</span>}
        {now}
      </div>
    </div>
  )
}

function FindingBox({
  n,
  f,
  before,
  active,
  tracing,
  echo,
  onSelect,
  onTrace,
}: {
  n: number
  f: Finding
  before?: Finding
  active: boolean
  tracing: boolean
  echo: Echo
  onSelect: (id: string) => void
  onTrace: () => void
}) {
  const confidenceChanged = before && (before.confidence.level !== f.confidence.level || before.confidence.by !== f.confidence.by)
  const removed = before?.gaps.filter(g => !f.gaps.some(now => now.text === g.text)) ?? []
  const added = before ? f.gaps.filter(g => !before.gaps.some(then => then.text === g.text)) : []
  const byAnalyst = f.confidence.by === 'analyst'
  const openGaps = f.gaps.filter(g => g.open).length

  return (
    <section aria-label={`Finding ${n}`} className={`box px-3 py-2 ${active ? 'outline outline-2 -outline-offset-4 outline-ink' : ''}`}>
      <div className="flex items-center gap-2">
        <h3 className="heading flex-1"><span className="label mr-1">{n}.</span>{f.short}</h3>
        <button type="button" className="btn btn-small shrink-0" aria-pressed={active} onClick={onTrace}>
          {active && tracing ? 'In trace' : 'Show trace'}
        </button>
      </div>
      {active && <p className="label">{f.claim}</p>}

      <div className="mt-2 flex border-t border-ink pt-1">
        <Count label="Mentions" now={f.mentions.length} before={before?.mentions.length} />
        <Count label="Traced origins" now={f.tracedOrigins} before={before?.tracedOrigins} />
        <Count label="Unresolved links" now={f.unresolvedLinks} before={before?.unresolvedLinks} />
      </div>
      <div className="label flex flex-wrap items-baseline gap-x-2 border-t border-ink pt-1">
        <span>Origins <IdList ids={f.origins.filter(o => o.counted).map(o => o.id)} onSelect={onSelect} empty="[none]" /></span>
        {f.unresolved.length > 0 && <span>Unresolved <IdList ids={f.unresolved.map(l => l.from)} onSelect={onSelect} empty="" /></span>}
        <span>Against <IdList ids={f.against} onSelect={onSelect} empty="[none]" /></span>
        {f.excluded.length > 0 && <span className="pencil">Excluded <IdList ids={f.excluded} onSelect={onSelect} empty="" /></span>}
        {f.dependOnExcluded.length > 0 && <span className="pencil">{f.dependOnExcluded.length} depend on an excluded source</span>}
      </div>
      {(removed.length > 0 || added.length > 0) && (
        <p className="label mt-1">
          {removed.map(g => <span key={g.text} className="struck mr-2">{g.text}</span>)}
          {added.map(g => <span key={g.text}>{g.text} <IdList ids={g.ids} onSelect={onSelect} empty="" /> </span>)}
        </p>
      )}
      {active ? <>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="label">Set confidence</span>
          <span className="flex-1" />
          <span className="no-print flex items-center gap-1">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                className="btn btn-small"
                aria-pressed={byAnalyst && f.confidence.level === l}
                onClick={() => echo.act({ kind: 'confidence', claimId: f.claimId, claimShort: f.short, level: l })}
              >
                {cap(l)}
              </button>
            ))}
          </span>
        </div>
        <p className="label mt-2">
          {confidenceChanged && (
            <span className="struck mr-2">
              {cap(before.confidence.level)}
              {before.confidence.by === 'machine' ? ', suggested' : ''}
            </span>
          )}
          {byAnalyst ? (
            <span className="pencil">
              {cap(f.confidence.level)}. Set by the analyst.{f.suggested.level !== f.confidence.level && <span className="machine not-italic"> Machine suggests {f.suggested.level}.</span>}
            </span>
          ) : (
            <span className="machine border border-dashed border-machine px-1">Machine suggests {f.suggested.level}.</span>
          )}
        </p>
        <details className="label mt-2">
          <summary className="cursor-pointer underline underline-offset-2">
            {openGaps ? 'Reasons and ' + openGaps + ' open ' + (openGaps === 1 ? 'gap' : 'gaps') : 'Reasons and resolved gaps'}
          </summary>
          <ul className="mt-1 list-disc pl-4">
            {f.confidence.reasons.map((r) => (
              <li key={r}>
                <Cited text={r} onSelect={onSelect} />
              </li>
            ))}
          </ul>
          <p className="typed mt-1 leading-[20px]">
            {f.gaps.length === 0 && '[no open gap recorded]'}
            {f.gaps.map((g, i) => (
              <span key={i}>
                {i > 0 && ' '}
                {g.text}
                {g.ids.length > 0 && (
                  <>
                    {' '}
                    <IdList ids={g.ids} onSelect={onSelect} empty="" />
                  </>
                )}
              </span>
            ))}
          </p>
        </details>
      </> : (
        <p className={`label mt-1 ${byAnalyst ? 'pencil' : 'machine'}`}>
          {byAnalyst ? 'Analyst set' : 'Machine suggests'} {f.confidence.level} confidence.
        </p>
      )}
    </section>
  )
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

export function Findings({ echo, activeClaim, tracing, onSelect, onTrace }: { echo: Echo; activeClaim: string; tracing: boolean; onSelect: (id: string) => void; onTrace: (claimId: string) => void }) {
  const before = echo.previous?.assessment.findings
  return (
    <>
      {echo.current.assessment.findings.map((f, n) => (
        <FindingBox
          key={f.claimId}
          n={n + 1}
          f={f}
          before={before?.find((b) => b.claimId === f.claimId)}
          active={activeClaim === f.claimId}
          tracing={tracing}
          echo={echo}
          onSelect={onSelect}
          onTrace={() => onTrace(f.claimId)}
        />
      ))}
    </>
  )
}

/** Minute sheet: a dated, initialled line for every analyst action. Nothing is erased. */
export function AnalystLog({ echo, onSelect }: { echo: Echo; onSelect: (id: string) => void }) {
  const lines = [...echo.lines].reverse()
  return (
    <Box label="Analyst log">
      {lines.length === 0 && <p className="pencil">AJ. Case opened for review.</p>}
      <ol className="flex flex-col gap-1">
        {lines.map((l) => (
          <li key={l.entry.id} className="pencil flex items-start justify-between gap-2">
            <span>
              <span className="font-typed not-italic">
                {l.entry.initials} {dtg(l.entry.at)}
              </span>{' '}
              <span className={l.undone ? 'line-through' : ''}>
                <Cited text={l.text} onSelect={onSelect} />
              </span>
            </span>
            {l.canUndo && (
              <button type="button" className="btn btn-small no-print shrink-0 not-italic text-ink" onClick={() => echo.act({ kind: 'undo', target: l.entry.id })}>
                Undo
              </button>
            )}
          </li>
        ))}
      </ol>
    </Box>
  )
}
