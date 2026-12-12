import type { Finding, Level } from '../engine/types'
import type { Echo } from '../state/useEcho'
import { dtg } from '../engine/dtg'
import { Box, Cited, IdList } from './common'

const LEVELS: Level[] = ['low', 'moderate', 'high']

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
  echo,
  onSelect,
  onTrace,
}: {
  n: number
  f: Finding
  before?: Finding
  active: boolean
  echo: Echo
  onSelect: (id: string) => void
  onTrace: () => void
}) {
  const confidenceChanged = before && (before.confidence.level !== f.confidence.level || before.confidence.by !== f.confidence.by)
  const gapsBefore = before?.gaps.map((g) => g.text).join(' ')
  const gapsNow = f.gaps.map((g) => g.text).join(' ')
  const byAnalyst = f.confidence.by === 'analyst'

  return (
    <Box label={`Finding ${n}`} className={active ? 'outline outline-2 -outline-offset-4 outline-ink' : ''}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="heading">{f.short}</h3>
        <button type="button" className="btn btn-small shrink-0" aria-pressed={active} onClick={onTrace}>
          {active ? 'In trace' : 'Show trace'}
        </button>
      </div>
      <p className="label">{f.claim}</p>

      <div className="label mt-2">Evidence in the active assessment</div>
      <div className="mt-1 flex border-t border-ink pt-1">
        <Count label="Mentions" now={f.mentions.length} before={before?.mentions.length} />
        <Count label="Traced origins" now={f.tracedOrigins} before={before?.tracedOrigins} />
        <Count label="Unresolved links" now={f.unresolvedLinks} before={before?.unresolvedLinks} />
      </div>
      <div className="flex border-b border-ink pb-1">
        <div className="label flex-1 pr-2">{f.dependOnExcluded.length > 0 && <span className="pencil">{f.dependOnExcluded.length} depend on an excluded source</span>}</div>
        <div className="flex-1 border-l border-ink px-2">
          <IdList ids={f.origins.filter((o) => o.counted).map((o) => o.id)} onSelect={onSelect} empty="[none]" />
        </div>
        <div className="flex-1 border-l border-ink px-2">
          <IdList ids={f.unresolved.map((l) => l.from)} onSelect={onSelect} empty="[none]" />
        </div>
      </div>

      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
        <dt className="label pt-1">Against</dt>
        <dd>
          <IdList ids={f.against} onSelect={onSelect} empty="[no conflicting record found]" />
        </dd>
        {f.excluded.length > 0 && (
          <>
            <dt className="label pt-1">Excluded</dt>
            <dd className="pencil">
              <IdList ids={f.excluded} onSelect={onSelect} empty="" />
            </dd>
          </>
        )}
      </dl>

      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="label">Analyst confidence</span>
        <span className="flex-1" />
        <span className="no-print flex items-center gap-1">
          <span className="label">Set</span>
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
          <span className="machine border border-dashed border-machine px-1">Machine suggests {f.suggested.level}. [not yet set by the analyst]</span>
        )}
      </p>
      <details className="label mt-1" open={active}>
        <summary className="cursor-pointer underline underline-offset-2">Reasons</summary>
        <ul className="mt-1 list-disc pl-4">
          {f.confidence.reasons.map((r) => (
            <li key={r}>
              <Cited text={r} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      </details>

      <div className="label mt-1">Gaps</div>
      <p className="typed leading-[20px]">
        {before && gapsBefore !== gapsNow && <span className="struck mr-2">{gapsBefore}</span>}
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
    </Box>
  )
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

export function Findings({ echo, activeClaim, onSelect, onTrace }: { echo: Echo; activeClaim: string; onSelect: (id: string) => void; onTrace: (claimId: string) => void }) {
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
