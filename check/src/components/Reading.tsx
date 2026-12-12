import { useState, type ReactNode } from 'react'
import type { Effective, ReportAnalysis, Story } from '../engine/analyse.ts'
import { resultFor, verifyPayload, type Verification } from '../engine/decision.ts'
import { callModel, FALLBACK, type VerifyResult } from '../lib/model.ts'
import { WebResult } from './WebResult.tsx'
import type { Caution, Mark } from '../engine/types.ts'
import { CAUTION_WORDS, CLS_TAG, CLS_WORDS } from '../engine/types.ts'
import { dtg } from '../engine/dtg.ts'
import type { Check } from '../state/useCheck.ts'
import { cap } from '../lib/text.ts'
import { FictionStamp } from './common.tsx'

const MARKS: Mark[] = ['first', 'second', 'anon', 'none', 'not-claim']

function markClass(r: Effective): string {
  if (r.remark) return 'sent sent-analyst'
  if (!r.claim) return 'sent'
  return `sent sent-${r.cls}`
}

function Tag({ r }: { r: Effective }) {
  if (r.remark) return <span className="tag tag-analyst">{CLS_TAG[r.remark.mark]}</span>
  if (!r.claim) return null
  const machine = r.cls === 'anon' || r.cls === 'none'
  return (
    <span className={`tag ${machine ? 'tag-machine' : ''}`}>
      {CLS_TAG[r.cls]}
      {r.inherited ? ', CONT.' : ''}
    </span>
  )
}

/** The selected report, verbatim, with each sentence carrying its mark. */
export function Reading({ check, reportId, sentence, onSentence, focus, verification }: { check: Check; reportId?: string; sentence?: number; onSentence: (n?: number) => void; focus?: Story; verification?: Verification }) {
  const story = check.current.story
  const a = story.reports.find((x) => x.report.id === reportId) ?? story.reports[0]
  if (!a) return <p className="typed p-4">The register is empty, so file a report or load one of the examples to begin.</p>
  const exclusion = check.current.derived.exclusions[a.report.id]
  const selected = sentence !== undefined ? a.readings[sentence] : undefined
  const cautions = story.cautions.filter((c) => c.reportId === a.report.id)

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-ink px-4 py-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="heading">
            <span className={`font-typed font-bold ${a.excluded ? 'struck' : ''}`}>{a.report.id}</span> <span className="font-typed">{a.report.source}</span>
            {a.report.example && <FictionStamp />}
          </h2>
          {a.excluded ? (
            <button type="button" className="btn btn-small" onClick={() => check.act({ kind: 'restore', reportId: a.report.id })}>
              Restore to the check
            </button>
          ) : (
            <button type="button" className="btn btn-small" onClick={() => check.act({ kind: 'exclude', reportId: a.report.id })}>
              Exclude from the check
            </button>
          )}
        </div>
        <div className="label break-all">Address: {a.report.url || '[address not given]'}</div>
        <WebCheck key={a.report.id} check={check} focus={focus} reportId={a.report.id} done={!!verification} />
        {a.excluded && exclusion && (
          <p className="pencil">
            Excluded by {exclusion.initials} {dtg(exclusion.at)}. It stays on file, but we leave it out of every count across reports until it's restored.
          </p>
        )}
        <p className="label mt-1">
          Each claim carries a tag and a line under it. <span className="tag">NAMED</span>means the report names a first-hand source and gets a solid ink line, <span className="tag">RELAYED</span>means it passes on another outlet, <span className="tag tag-machine">ANON</span>means the source isn't named and gets a dashed violet line, and{' '}
          <span className="tag tag-machine">NONE</span>means no source is given at all, shown with a dashed violet box. Tags in <span className="tag tag-analyst">PENCIL</span>are the analyst's own re-marks, and clicking any sentence opens the reason behind its mark.
        </p>
      </header>
      {a.report.extracted && <ModelDescription x={a.report.extracted} hasText={a.sentences.length > 0} />}
      <div className="flex-1 px-4 py-3">
        {a.sentences.length === 0 ? (
          <p className="typed">{a.report.extracted ? 'There was no text in this item for our rules to read. [no text to read]' : '[no text to read]'}</p>
        ) : (
          <Record a={a} selected={sentence} onSentence={onSentence} />
        )}
      </div>
      {selected && <Slip key={`${a.report.id}.${selected.sentence.index}`} verification={verification} check={check} a={a} r={selected} cautions={cautions} onClose={() => onSentence(undefined)} />}
    </div>
  )
}

/** What the model said about a link, image or clip. A machine mark: violet and dashed, never read by the rules. */
function ModelDescription({ x, hasText }: { x: NonNullable<ReportAnalysis['report']['extracted']>; hasText: boolean }) {
  return (
    <section className="machine-box mx-4 mt-3 flex gap-3 px-3 py-2">
      {x.thumb && <img src={x.thumb} alt="Thumbnail of the uploaded image" className="h-20 w-auto border border-dashed border-machine" />}
      <div>
        <div className="label">{x.model?.startsWith('none') ? 'Description from the page, read directly by our server, which our rules don\'t use' : `Description by the model${x.model ? ` (${x.model})` : ''}, which our rules don't use`}</div>
        <p>{x.description || '[the model gave no description]'}</p>
        {x.caption && <p className="label">Caption given by the analyst: {x.caption}</p>}
        {(x.title || x.date) && <p className="label">{[x.title && `Title: ${x.title}`, x.date && `Date: ${x.date}`].filter(Boolean).join('. ')}</p>}
        {x.notes.length > 0 && <p className="label">Model notes: {x.notes.join(' ')}</p>}
        {hasText && <p className="label">The text below is what the model read from this item, and the marks on it come from our rules.</p>}
      </div>
    </section>
  )
}

/** Runs the model's web check on the selected report. Logged as an analyst action, so it can be undone. */
function WebCheck({ check, focus, reportId, done }: { check: Check; focus?: Story; reportId: string; done: boolean }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const payload = focus ? verifyPayload(focus) : undefined
  const run = async () => {
    if (!payload) return
    setBusy(true)
    setMessage('')
    const reply = await callModel<VerifyResult>(payload)
    setBusy(false)
    if (!reply.ok) {
      setMessage(`${FALLBACK} ${reply.reason}`)
      return
    }
    const result: VerifyResult = { sources: Array.isArray(reply.result.sources) ? reply.result.sources : [], claim: reply.result.claim ?? { status: 'not_found', evidence: '', links: [] } }
    check.act({ kind: 'verify', reportId, claim: payload.claim, model: reply.model, result })
  }
  return (
    <div className="no-print mt-1 flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-small" disabled={busy || !payload} onClick={run}>
        {done ? 'Check named sources on the web again' : 'Check named sources on the web'}
      </button>
      <span className="label machine">This sends the main claim and the named sources to Google's Gemini model, which searches the web.</span>
      {busy && <span className="typed">Searching the web for the named sources.</span>}
      {message && (
        <span role="alert" className="label">
          {message}
        </span>
      )}
    </div>
  )
}

function Record({ a, selected, onSentence }: { a: ReportAnalysis; selected?: number; onSentence: (n?: number) => void }) {
  const text = a.report.text
  const parts: ReactNode[] = []
  let pos = 0
  for (const r of a.readings) {
    const { start, end, index } = r.sentence
    if (start > pos) parts.push(<span key={`g${index}`}>{text.slice(pos, start)}</span>)
    parts.push(
      <span key={`s${index}`}>
        <Tag r={r} />
        <span
          role="button"
          tabIndex={0}
          aria-pressed={selected === index}
          aria-label={`Sentence ${index + 1}, ${r.remark ? `analyst: ${CLS_WORDS[r.remark.mark]}` : r.claim ? CLS_WORDS[r.cls] : 'not a claim'}`}
          className={markClass(r)}
          onClick={() => onSentence(selected === index ? undefined : index)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onSentence(selected === index ? undefined : index)
            }
          }}
        >
          {text.slice(start, end)}
        </span>
      </span>,
    )
    pos = end
  }
  if (pos < text.length) parts.push(<span key="tail">{text.slice(pos)}</span>)
  return <div className="record typed">{parts}</div>
}

/** The reason slip: the class, the exact matched words, why, and the re-mark buttons. */
function Slip({ check, a, r, cautions, onClose, verification }: { check: Check; a: ReportAnalysis; r: Effective; cautions: Caution[]; onClose: () => void; verification?: Verification }) {
  const m = r.machine
  const [speaker, setSpeaker] = useState(r.hit?.speaker && !r.hit.speaker.startsWith('[') ? r.hit.speaker : '')
  const here = cautions.flatMap((c) => c.hits.filter((h) => h.sentence === r.sentence.index).map((h) => ({ kind: c.kind, quote: h.quote })))
  const machineWords = m.claim ? CLS_WORDS[m.cls] : 'not a claim'
  const ref = `${a.report.id}.${r.sentence.index + 1}`

  const remark = (mark: Mark | 'machine') =>
    check.act({
      kind: 'remark',
      reportId: a.report.id,
      sentence: r.sentence.index,
      mark,
      speaker: mark === 'first' || mark === 'second' ? speaker.trim() || undefined : undefined,
      was: r.remark ? `${CLS_WORDS[r.remark.mark]} (analyst)` : machineWords,
    })

  return (
    <section className="slip px-3 pb-3 pt-2" aria-label={`Reason slip for ${ref}`}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="label">Reason slip, {ref}</div>
        <button type="button" className="btn btn-small" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="mt-1">
        <span className="label">Machine reading </span>
        <span className={m.claim && (m.cls === 'first' || m.cls === 'second') ? 'font-semibold' : 'machine font-semibold'}>{cap(machineWords)}</span>
        {m.inherited && <span className="machine">, carried from an earlier sentence</span>}
      </p>
      {m.hit ? (
        <>
          <p className="mt-1">
            <span className="label">Matched words </span>
            <span className="typed">"{m.hit.match}"</span>
            {m.hit.speaker && <span className="label"> Source: {m.hit.speaker}{m.hit.org && m.hit.org !== m.hit.speaker ? `, for ${m.hit.org}` : ''}</span>}
          </p>
          <p className={m.cls === 'anon' ? 'machine' : ''}>
            <span className="label text-ink">Why </span>
            {m.hit.why}
          </p>
        </>
      ) : (
        <p className="machine">{m.claim ? 'None of our attribution rules matched this sentence, so we treat it as giving no source. [no source given]' : m.claimWhy}</p>
      )}
      <p className="label">
        {m.claim ? 'Counted as a claim: ' : 'Not counted as a claim: '}
        {m.claimWhy}
      </p>
      {m.also.length > 0 && (
        <p className="label">
          Also found:{' '}
          {m.also.slice(0, 4).map((h, n) => (
            <span key={n}>
              {n > 0 && '; '}"{h.match}" ({CLS_WORDS[h.cls]})
            </span>
          ))}
          . When more than one rule fires, we let a named first-hand source win over a relayed one and a relayed one win over an unnamed one, except where an earlier attribution introduces the rest of the sentence with "that".
        </p>
      )}
      {here.length > 0 && (
        <p className="label">
          Cautions here:{' '}
          {here.map((h, n) => (
            <span key={n}>
              {n > 0 && '; '}
              {CAUTION_WORDS[h.kind]} "{h.quote}"
            </span>
          ))}
        </p>
      )}
      {resultFor(verification, r.hit?.speaker) && <WebResult r={resultFor(verification, r.hit?.speaker)!} />}
      {r.remark && (
        <p className="pencil mt-1">
          Re-marked as {CLS_WORDS[r.remark.mark]}
          {r.remark.speaker ? ` (${r.remark.speaker})` : ''} by {r.remark.initials} {dtg(r.remark.at)}.
        </p>
      )}
      <div className="no-print mt-2 border-t border-ink pt-2">
        <div className="label">Re-mark this sentence</div>
        <label className="field mt-1">
          <span>Source name, for a named mark (optional)</span>
          <input value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="[as read by the machine]" />
        </label>
        <div className="mt-1 flex flex-wrap gap-1">
          {MARKS.map((mk) => (
            <button key={mk} type="button" className="btn btn-small" aria-pressed={r.remark?.mark === mk} onClick={() => remark(mk)}>
              {cap(CLS_WORDS[mk])}
            </button>
          ))}
          {r.remark && (
            <button type="button" className="btn btn-small" onClick={() => remark('machine')}>
              Return to machine reading
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
