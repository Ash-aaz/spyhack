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
    <section className="box border-0 px-4 py-3" aria-label="Suggested action" aria-live="polite" aria-atomic="true">
      <div className="registry-bar">
        <span>Suggested action</span>
        <button type="button" className="link" onClick={onBrief}>{state}</button>
      </div>
      {oldAction && oldAction !== action && <p className="label struck mt-1">{oldAction}</p>}
      <p className="heading mt-1">{action}</p>
    </section>
  )
}

/** A count with the strike-and-retype change mark. */
function Count({ label, now, before }: { label: string; now: number; before?: number }) {
  const changed = before !== undefined && before !== now
  return (
    <div className="flex min-w-0 flex-col justify-between">
      <div className="label font-medium">{label}</div>
      {changed && <span className="sr-only">Previously {before}, now {now}</span>}
      <div className="text-count font-semibold tabular-nums" aria-hidden={changed}>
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
    <section aria-label={`Finding ${n}`} className={`box py-3 pr-4 ${active ? 'border-y-0 border-r-0 border-l-4 pl-3' : 'border-0 pl-4'}`}>
      <div className="flex items-baseline gap-2">
        <h3 className="heading min-w-0 flex-1"><span className="mr-1">{n}.</span>{f.short}</h3>
        <button type="button" className="link shrink-0" aria-pressed={active} onClick={onTrace}>
          {active && tracing ? 'In trace' : 'Show trace'}
        </button>
      </div>
      {active && <p className="mt-1">{f.claim}</p>}

      <div className="mt-3 grid grid-cols-[0.85fr_1.1fr_1.25fr] gap-2">
        <Count label="Mentions" now={f.mentions.length} before={before?.mentions.length} />
        <Count label="Traced origins" now={f.tracedOrigins} before={before?.tracedOrigins} />
        <Count label="Unresolved links" now={f.unresolvedLinks} before={before?.unresolvedLinks} />
      </div>
      <div className="mt-2 grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-3">
        <span>Origins</span>
        <IdList ids={f.origins.filter(o => o.counted).map(o => o.id)} onSelect={onSelect} empty="[none]" />
        {f.unresolved.length > 0 && <>
          <span>Unresolved</span>
          <IdList ids={f.unresolved.map(l => l.from)} onSelect={onSelect} empty="" />
        </>}
        <span>Against</span>
        <IdList ids={f.against} onSelect={onSelect} empty="[none]" />
        {f.excluded.length > 0 && <>
          <span className="pencil">Excluded</span>
          <span className="pencil"><IdList ids={f.excluded} onSelect={onSelect} empty="" /></span>
        </>}
        {f.dependOnExcluded.length > 0 && <span className="pencil col-span-2">{f.dependOnExcluded.length} depend on an excluded source</span>}
      </div>
      {(removed.length > 0 || added.length > 0) && (
        <p className="label mt-1">
          {removed.map(g => <span key={g.text} className="struck mr-2">{g.text}</span>)}
          {added.map(g => <span key={g.text}>{g.text} <IdList ids={g.ids} onSelect={onSelect} empty="" /> </span>)}
        </p>
      )}
      {active ? <>
        <div className="registry-bar mt-3">
          <span>Set confidence</span>
          <span className="no-print flex items-center gap-1">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                className={`btn btn-small ${byAnalyst && f.confidence.level === l ? 'btn-primary' : ''}`}
                aria-pressed={byAnalyst && f.confidence.level === l}
                onClick={() => echo.act({ kind: 'confidence', claimId: f.claimId, claimShort: f.short, level: l })}
              >
                {cap(l)}
              </button>
            ))}
          </span>
        </div>
        <p className="mt-1">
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
            <span className="machine border-b border-dashed">Machine suggests {f.suggested.level}.</span>
          )}
        </p>
        <details className="mt-2">
          <summary className="cursor-pointer underline underline-offset-2">
            {openGaps ? 'Reasons and ' + openGaps + ' open ' + (openGaps === 1 ? 'gap' : 'gaps') : 'Reasons and resolved gaps'}
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {f.confidence.reasons.map((r) => (
              <li key={r}>
                <Cited text={r} onSelect={onSelect} />
              </li>
            ))}
          </ul>
          <p className="mt-2">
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
        <p className={`mt-2 ${byAnalyst ? 'pencil' : 'machine'}`}>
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
    <Box label="Analyst log" className="border-0">
      {lines.length === 0 && <p className="pencil">AJ. Case opened for review.</p>}
      <ol className="flex flex-col gap-3">
        {lines.map((l) => (
          <li key={l.entry.id} className="pencil flex items-start justify-between gap-2">
            <span>
              <span className="label block not-italic">
                {l.entry.initials} {dtg(l.entry.at)}
              </span>{' '}
              <span className={l.undone ? 'line-through' : ''}>
                <Cited text={l.text} onSelect={onSelect} />
              </span>
            </span>
            {l.canUndo && (
              <button type="button" className="link no-print shrink-0 not-italic text-ink" onClick={() => echo.act({ kind: 'undo', target: l.entry.id })}>
                Undo
              </button>
            )}
          </li>
        ))}
      </ol>
    </Box>
  )
}
