import type { ReactNode } from 'react'
import type { Ref } from '../engine/types.ts'
import { refText } from '../engine/analyse.ts'

export type OnRef = (ref: Ref) => void

/** A report or sentence reference as a link that opens it in the Reading tab. */
export function RefLink({ r, onRef }: { r: Ref; onRef: OnRef }) {
  return (
    <button type="button" className="link font-typed" onClick={() => onRef(r)}>
      {refText(r)}
    </button>
  )
}

export function Refs({ refs, onRef }: { refs: Ref[]; onRef: OnRef }) {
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
        </span>
      ))}
      {')'}
    </span>
  )
}

/** Text with every report or sentence reference (R-001, R-001.4) turned into a link. */
export function Cited({ text, onRef }: { text: string; onRef: OnRef }) {
  const parts = text.split(/(R-\d{3}(?:\.\d+)?)/g)
  return (
    <>
      {parts.map((p, n) => {
        const m = /^(R-\d{3})(?:\.(\d+))?$/.exec(p)
        return m ? <RefLink key={n} r={{ reportId: m[1], sentence: m[2] ? Number(m[2]) - 1 : undefined }} onRef={onRef} /> : <span key={n}>{p}</span>
      })}
    </>
  )
}

export function Banner({ fictional }: { fictional: boolean }) {
  return (
    <div className="stamp flex gap-6 bg-desk px-4 py-1 text-body text-sheet">
      <span>Sourcing check. Not a verdict.</span>
      {fictional && <span>Fictional exercise</span>}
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

const DESKS: [string, string][] = [
  ['Response', '../response/'],
  ['Registry', '../registry/'],
  ['Check', '../check/'],
]

/** Links between the desks of the assembled site. They resolve only there, not under the dev server. */
export function DeskSwitcher() {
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
        ) : (
          <a key={name} className="btn btn-small" href={href}>
            {name}
          </a>
        ),
      )}
    </nav>
  )
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
export const firstWords = (s: string, n = 8) => {
  const w = s.replace(/\s+/g, ' ').trim().split(' ')
  return w.length > n ? `${w.slice(0, n).join(' ')} ...` : w.join(' ') || '[no text]'
}
