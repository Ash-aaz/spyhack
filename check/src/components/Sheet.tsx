import type { ReactNode } from 'react'
import { CAVEAT, refText } from '../engine/analyse.ts'
import { CAUTION_WORDS, CLS_WORDS } from '../engine/types.ts'
import { dtg } from '../engine/dtg.ts'
import type { Check } from '../state/useCheck.ts'
import { Cited, Refs, type OnRef } from './common.tsx'

const short = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n - 3).trimEnd()}...` : s)

function Para({ n, heading, children }: { n: number; heading: string; children: ReactNode }) {
  return (
    <section className="registry-section">
      <h3 className="heading">
        {n}. {heading}
      </h3>
      <div className="typed mt-1">{children}</div>
    </section>
  )
}

/** A printable one-page sourcing sheet, laid out as a cable. Every statement points at what it rests on. */
export function Sheet({ check, onRef, fictional }: { check: Check; onRef: OnRef; fictional: boolean }) {
  const { story, derived } = check.current
  const at = check.entries.at(-1)?.at ?? '[no action yet]'
  const live = story.reports.filter((a) => !a.excluded)
  const subject = live[0] ? `${live[0].report.source}: ${short(live[0].sentences[0]?.text ?? '[no text]', 70)}` : '[no report included]'
  const weak = live.flatMap((a) => a.readings.filter((r) => r.claim && (r.cls === 'anon' || r.cls === 'none')).map((r) => ({ id: a.report.id, r })))
  const remarked = live.flatMap((a) => a.readings.filter((r) => r.remark).map((r) => ({ id: a.report.id, r })))
  const t = story.trace

  return (
    <article className="cable box mx-auto my-3 max-w-[80ch] px-5 py-4" aria-label="Sourcing sheet">
      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="stamp text-heading">Sourcing check. Not a verdict.</h2>
          {fictional && <span className="stamp">Fictional exercise</span>}
        </div>
        <div className="typed my-2 border-y border-ink py-1">
          <div>{at.startsWith('[') ? at : dtg(at)}</div>
          <div>FROM ECHO CHECK / TO DUTY PRESS OFFICER</div>
          <div>SUBJECT SOURCING OF {subject.toUpperCase()}</div>
          <div>
            REPORTS {live.map((a) => a.report.id).join(' ') || '[none]'}
            {derived.excluded.size > 0 && ` / EXCLUDED ${[...derived.excluded].join(' ')}`}
          </div>
        </div>
        <div className="no-print flex justify-end">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Print sheet
          </button>
        </div>
      </header>

      <Para n={1} heading="Standing and handling">
        <p>
          {story.standing}. {story.handling}
        </p>
        <p>{CAVEAT}</p>
        <p>
          {story.counts.claims} claims; {story.counts.named} with a named first-hand source; {story.counts.anonOrNone} with an unnamed source or none; {story.counts.relayed} relayed.
        </p>
        {story.reasons.map((r, n) => (
          <p key={n}>
            <Cited text={r.text} onRef={onRef} />
            <Refs refs={r.refs} onRef={onRef} />
          </p>
        ))}
        <p className="pencil">
          {derived.confidence ? `Analyst confidence: ${derived.confidence.level}. ${derived.confidence.initials} ${dtg(derived.confidence.at)}.` : ''}
        </p>
        {!derived.confidence && <p>Analyst confidence: [not set by the analyst]</p>}
      </Para>

      <Para n={2} heading="Named sources">
        {story.first.length === 0 && <p>[no named first-hand source]</p>}
        {story.groups.map((g, n) => (
          <p key={n}>
            {String.fromCharCode(97 + n)}. {g.map((x) => `${x.name}${x.org && x.org !== x.name ? ` for ${x.org}` : ''}${x.docs.length ? ` (${x.docs.join(', ')})` : ''}`).join('; ')}
            {g.length > 1 && ', one voice'}
            <Refs refs={g.flatMap((x) => x.supports)} onRef={onRef} />
          </p>
        ))}
        {story.second.length > 0 && (
          <p>
            Relayed: {story.second.map((x) => x.name).join('; ')}
            <Refs refs={story.second.flatMap((x) => x.supports)} onRef={onRef} />
          </p>
        )}
      </Para>

      <Para n={3} heading="Anonymous and unsourced claims">
        {weak.length === 0 && <p>[none]</p>}
        {weak.slice(0, 8).map(({ id, r }) => (
          <p key={`${id}.${r.sentence.index}`}>
            {r.cls === 'anon' ? 'Unnamed' : 'No source'}: "{short(r.sentence.text)}"
            <Refs refs={[{ reportId: id, sentence: r.sentence.index }]} onRef={onRef} />
          </p>
        ))}
        {weak.length > 8 && <p>[{weak.length - 8} more not listed]</p>}
      </Para>

      <Para n={4} heading="Cautions">
        {story.cautions.length === 0 && <p>[no caution found]</p>}
        {story.cautions.map((c, n) => (
          <p key={n}>
            {CAUTION_WORDS[c.kind]}: <Cited text={c.note} onRef={onRef} /> "{short(c.hits[0]?.quote ?? '', 70)}"
            <Refs refs={[{ reportId: c.reportId, sentence: c.hits[0]?.sentence }]} onRef={onRef} />
          </p>
        ))}
      </Para>

      <Para n={5} heading="Independence">
        <p>
          {t.counts.reports} reports, {t.counts.tracedOrigins} traced origins, {t.counts.unresolvedLinks} unresolved links.
        </p>
        {t.origins.map((g) => (
          <p key={g.heads.join('+')}>
            <Cited text={g.reason} onRef={onRef} />
            {g.copies.length > 0 && (
              <>
                {' '}
                Leading back: <Cited text={g.copies.map((c) => c.reportId).join(' ')} onRef={onRef} />.
              </>
            )}
          </p>
        ))}
        {t.unresolved.map((u) => (
          <p key={u.reportId}>
            <Cited text={u.reason} onRef={onRef} />
          </p>
        ))}
        {t.links
          .filter((l) => l.kind === 'possible')
          .map((l) => (
            <p key={`${l.from}-${l.to}`} className="machine">
              <Cited text={l.reason} onRef={onRef} />
            </p>
          ))}
      </Para>

      <Para n={6} heading="What to check next">
        {story.next.map((x, n) => (
          <p key={n}>
            {String.fromCharCode(97 + (n % 26))}. <Cited text={x.text} onRef={onRef} />
            <Refs refs={x.refs} onRef={onRef} />
          </p>
        ))}
        {story.next.length === 0 && <p>[nothing to check]</p>}
      </Para>

      <Para n={7} heading="Limits">
        <p>
          Reads the words on the page only: who is named as standing behind each claim. It does not check facts, images, audio or video, and it cannot tell whether a named source exists or said this. Honest breaking news often rests on unnamed sources. A
          state actor can invent a named source. The tool flags what to verify; it verifies nothing.
        </p>
        {remarked.length > 0 && (
          <p className="pencil">
            Re-marked by the analyst:{' '}
            {remarked.map(({ id, r }, n) => (
              <span key={n}>
                {n > 0 && '; '}
                {refText({ reportId: id, sentence: r.sentence.index })} as {CLS_WORDS[r.remark!.mark]}
              </span>
            ))}
            .
          </p>
        )}
      </Para>
      <footer className="registry-section flex justify-between">
        <span className="stamp">Sourcing check. Not a verdict.</span>
        {fictional && <span className="stamp">Fictional exercise</span>}
      </footer>
    </article>
  )
}
