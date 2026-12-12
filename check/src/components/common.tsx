import type { ReactNode } from 'react'
import type { Ref } from '../engine/types.ts'
import { refText } from '../engine/analyse.ts'
import { builtDesks, DESKS } from '../lib/desks.ts'

export type OnRef = (ref: Ref) => void

/** A report or sentence reference as a link that opens it in the Reading tab. */
export function RefLink({ r, onRef }: { r: Ref; onRef: OnRef }) {
  return (
    <button type="button" className="link font-typed" onClick={() => onRef(r)}>
      {refText(r)}
    </button>
  )
}

/** The stamp carried by every built-in fictional record, wherever it is cited. */
export function FictionStamp() {
  return <span className="stamp ml-1 whitespace-nowrap border border-current px-1 text-label">Fictional exercise</span>
}

export function Refs({ refs, onRef, fictional }: { refs: Ref[]; onRef: OnRef; fictional?: Set<string> }) {
  const seen = new Set<string>()
  const list = refs.filter((r) => {
    const k = refText(r)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  if (!list.length) return null
  return (
    <span className="typed">
      {' ('}
      {list.map((r, n) => (
        <span key={refText(r)}>
          {n > 0 && ' '}
          <RefLink r={r} onRef={onRef} />
          {fictional?.has(r.reportId) && <FictionStamp />}
        </span>
      ))}
      {')'}
    </span>
  )
}

/** Text with every report or sentence reference (R-001, R-001.4) turned into a link. */
export function Cited({ text, onRef, fictional }: { text: string; onRef: OnRef; fictional?: Set<string> }) {
  const parts = text.split(/(R-\d{3}(?:\.\d+)?)/g)
  return (
    <>
      {parts.map((p, n) => {
        const m = /^(R-\d{3})(?:\.(\d+))?$/.exec(p)
        if (!m) return <span key={n}>{p}</span>
        return (
          <span key={n}>
            <RefLink r={{ reportId: m[1], sentence: m[2] ? Number(m[2]) - 1 : undefined }} onRef={onRef} />
            {fictional?.has(m[1]) && <FictionStamp />}
          </span>
        )
      })}
    </>
  )
}

export function Banner({ fictional }: { fictional: boolean }) {
  return (
    <div className="stamp flex gap-6 bg-desk px-4 py-1 text-body text-sheet">
      <span>ECHO Check reads how a report is sourced. It doesn't decide whether the report is true.</span>
      {fictional && <span>Contains fictional exercise records</span>}
    </div>
  )
}

/** A ruled form box with its label inside the top-left corner. */
export function Box({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={`box px-3 pb-3 pt-2 ${className}`}>
      <div className="label mb-1">{label}</div>
      {children}
    </section>
  )
}

/** A count with the strike-and-retype change mark, as in app/src/components/Findings.tsx. */
export function Count({ label, now, before }: { label: string; now: number; before?: number }) {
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

/** Links between the desks of the assembled site. A desk that was not built is shown, but not as a link. */
export function DeskSwitcher() {
  const built = builtDesks(import.meta.env.VITE_DESKS as string | undefined)
  return (
    <nav aria-label="Desks" className="no-print flex items-center gap-1">
      <a className="btn btn-small" href="../">
        ECHO
      </a>
      {DESKS.map(([name, href]) =>
        name === 'Check' ? (
          <span key={name} className="btn btn-small btn-primary" aria-current="page">
            {name}
          </span>
        ) : built.has(href.replace(/[./]/g, '')) ? (
          <a key={name} className="btn btn-small" href={href}>
            {name}
          </a>
        ) : (
          <span key={name} className="btn btn-small" aria-disabled="true" title="[not yet filed]">
            {name}
          </span>
        ),
      )}
    </nav>
  )
}

