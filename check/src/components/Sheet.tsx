import type { ReactNode } from 'react'
import { CAVEAT, refText, type Story } from '../engine/analyse.ts'
import { CAUTION_WORDS, CLS_WORDS } from '../engine/types.ts'
import { dtg } from '../engine/dtg.ts'
import type { Check } from '../state/useCheck.ts'
import { Cited, FictionStamp, Refs, type OnRef } from './common.tsx'
import { fictionalIds, fictionNotice } from '../lib/fiction.ts'

const short = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n - 3).trimEnd()}...` : s)

function Para({ n, heading, children, fiction }: { n: number; heading: string; children: ReactNode; fiction?: boolean }) {
  return (
    <section className="registry-section">
      <h3 className="heading">
        {n}. {heading}
        {fiction && <FictionStamp />}
      </h3>
      <div className="typed mt-1">{children}</div>
    </section>
  )
}

/** A printable one-page sourcing sheet, laid out as a cable. Every statement points at what it rests on. */
export function Sheet({ check, story, onRef }: { check: Check; story?: Story; onRef: OnRef }) {
  const { derived } = check.current
  const fictional = fictionalIds(derived.reports)
  const notice = fictionNotice(derived.reports)
  // Every citation of a built-in record carries its own stamp, on screen and in print.
  if (!story) return <p className="typed p-4">The register is empty, so file a report or load one of the examples to begin.</p>
  const full = check.current.story
  const at = check.entries.at(-1)?.at ?? '[no action yet]'
  const live = story.reports
  const subject = live[0] ? `${live[0].report.source}: ${short(live[0].sentences[0]?.text ?? '[no text]', 70)}` : '[no report included]'
  const weak = live.flatMap((a) => a.readings.filter((r) => r.claim && (r.cls === 'anon' || r.cls === 'none')).map((r) => ({ id: a.report.id, r })))
  const remarked = live.flatMap((a) => a.readings.filter((r) => r.remark).map((r) => ({ id: a.report.id, r })))
  const t = full.trace
  const me = live[0]?.report
  const conf = me ? derived.confidence[me.id] : undefined

  return (
    <article className="cable box mx-auto my-3 max-w-[80ch] px-5 py-4" aria-label="Sourcing sheet">
      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="stamp text-heading">ECHO Check reads how a report is sourced. It doesn't decide whether the report is true.</h2>
          {me?.example && <span className="stamp">Fictional exercise</span>}
        </div>
        {notice && <p className="stamp mt-1 border border-ink px-2 py-1">{notice}</p>}
        <div className="typed my-2 border-y border-ink py-1">
          <div>{at.startsWith('[') ? at : dtg(at)}</div>
          <div>FROM ECHO CHECK / TO DUTY PRESS OFFICER</div>
          <div>SUBJECT SOURCING OF {subject.toUpperCase()}</div>
          <div>
            REPORT {me?.id ?? '[none]'}
            {me?.example && <FictionStamp />}
            {live[0]?.excluded && ' / EXCLUDED FROM THE CHECK'}
          </div>
          <div>ACROSS ALL INCLUDED REPORTS {full.included.join(' ') || '[none]'}</div>
        </div>
        <div className="no-print flex justify-end">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Print sheet
          </button>
        </div>
      </header>

      <Para n={1} heading="Standing and handling" fiction={me?.example}>
        <p>
          {story.standing}. {story.handling}
        </p>
        <p>{CAVEAT}</p>
        <p>
          Of the {story.counts.claims} claims in this report, {story.counts.named} name a first-hand source, {story.counts.anonOrNone} give an unnamed source or none, and {story.counts.relayed} pass on another outlet.
        </p>
        {story.reasons.map((r, n) => (
          <p key={n}>
            <Cited text={r.text} onRef={onRef} fictional={fictional} />
            <Refs refs={r.refs} onRef={onRef} fictional={fictional} />
          </p>
        ))}
        <p className="pencil">
          {conf ? `Analyst confidence in ${me?.id}: ${conf.level}. ${conf.initials} ${dtg(conf.at)}.` : ''}
        </p>
        {!conf && <p>Analyst confidence in {me?.id}: [not set by the analyst]</p>}
      </Para>

      <Para n={2} heading="Named sources" fiction={me?.example}>
        {story.first.length === 0 && <p>[no named first-hand source]</p>}
        {story.groups.map((g, n) => (
          <p key={n}>
            {String.fromCharCode(97 + n)}. {g.map((x) => `${x.name}${x.org && x.org !== x.name ? ` for ${x.org}` : ''}${x.docs.length ? ` (${x.docs.join(', ')})` : ''}`).join('; ')}
            {g.length > 1 && ', one voice'}
            <Refs refs={g.flatMap((x) => x.supports)} onRef={onRef} fictional={fictional} />
          </p>
        ))}
        {story.second.length > 0 && (
          <p>
            Relayed: {story.second.map((x) => x.name).join('; ')}
            <Refs refs={story.second.flatMap((x) => x.supports)} onRef={onRef} fictional={fictional} />
          </p>
        )}
      </Para>

      <Para n={3} heading="Anonymous and unsourced claims" fiction={me?.example}>
        {weak.length === 0 && <p>[none]</p>}
        {weak.slice(0, 8).map(({ id, r }) => (
          <p key={`${id}.${r.sentence.index}`}>
            {r.cls === 'anon' ? 'Unnamed' : 'No source'}: "{short(r.sentence.text)}"
            <Refs refs={[{ reportId: id, sentence: r.sentence.index }]} onRef={onRef} fictional={fictional} />
          </p>
        ))}
        {weak.length > 8 && <p>[{weak.length - 8} more not listed]</p>}
      </Para>

      <Para n={4} heading="Cautions" fiction={me?.example}>
        {story.cautions.length === 0 && <p>[no caution found]</p>}
        {story.cautions.map((c, n) => (
          <p key={n}>
            {CAUTION_WORDS[c.kind]}: <Cited text={c.note} onRef={onRef} fictional={fictional} /> "{short(c.hits[0]?.quote ?? '', 70)}"
            <Refs refs={[{ reportId: c.reportId, sentence: c.hits[0]?.sentence }]} onRef={onRef} fictional={fictional} />
          </p>
        ))}
      </Para>

      <Para n={5} heading="Independence across all included reports" fiction={fictional.size > 0}>
        <p>
          {t.counts.reports} reports, {t.counts.tracedOrigins} traced origins, {t.counts.unresolvedLinks} unresolved links.
        </p>
        {t.origins.map((g) => (
          <p key={g.heads.join('+')}>
            <Cited text={g.reason} onRef={onRef} fictional={fictional} />
            {g.copies.length > 0 && (
              <>
                {' '}
                Leading back: <Cited text={g.copies.map((c) => c.reportId).join(' ')} onRef={onRef} fictional={fictional} />.
              </>
            )}
          </p>
        ))}
        {t.unresolved.map((u) => (
          <p key={u.reportId}>
            <Cited text={u.reason} onRef={onRef} fictional={fictional} />
          </p>
        ))}
        {t.links
          .filter((l) => l.kind === 'possible')
          .map((l) => (
            <p key={`${l.from}-${l.to}`} className="machine">
              <Cited text={l.reason} onRef={onRef} fictional={fictional} />
            </p>
          ))}
      </Para>

      <Para n={6} heading="What to check next" fiction={me?.example}>
        {story.next.map((x, n) => (
          <p key={n}>
            {String.fromCharCode(97 + (n % 26))}. <Cited text={x.text} onRef={onRef} fictional={fictional} />
            <Refs refs={x.refs} onRef={onRef} fictional={fictional} />
          </p>
        ))}
        {story.next.length === 0 && <p>[nothing to check]</p>}
      </Para>

      <Para n={7} heading="Limits" fiction={me?.example}>
        <p>
          ECHO Check's rules read the words of the report and who they name for each claim, and where a link, image or clip was used, Google's Gemini model supplied that text and any description, which the rules don't use. Where a PDF was used, our server read the file's own text. Neither can tell whether a named source exists or really said this, and the model's web check, where it was run, is a suggestion to follow up rather than a verification. Honest breaking news often rests on unnamed sources, and
          a state actor could invent a named source, which is why we treat this sheet as a list of things to verify rather than a verification.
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
        <span className="stamp">ECHO Check reads how a report is sourced. It doesn't decide whether the report is true.</span>
        {notice && <span className="stamp">{notice}</span>}
      </footer>
    </article>
  )
}
