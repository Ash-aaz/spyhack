import type { ReactNode } from 'react'

/** Evidence ID as a link that selects the item. */
export function IdLink({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  return (
    <button type="button" className="link id-link" onClick={() => onSelect(id)}>
      {id}
    </button>
  )
}

/** Text with every evidence ID turned into a link. */
export function Cited({ text, onSelect }: { text: string; onSelect: (id: string) => void }) {
  const parts = text.split(/(E-\d{3})/g)
  return <>{parts.map((p, n) => (/^E-\d{3}$/.test(p) ? <IdLink key={n} id={p} onSelect={onSelect} /> : <span key={n}>{p}</span>))}</>
}

export function IdList({ ids, onSelect, empty }: { ids: string[]; onSelect: (id: string) => void; empty: string }) {
  if (!ids.length) return <span>{empty}</span>
  return (
    <span>
      {ids.map((id, n) => (
        <span key={id}>
          {n > 0 && ' '}
          <IdLink id={id} onSelect={onSelect} />
        </span>
      ))}
    </span>
  )
}

export function Banner({ custom = false }: { custom?: boolean }) {
  return <div className="exercise-band">
    {custom ? 'Your case / Saved in this browser' : 'Fictional exercise / Northbridge example'}
  </div>
}

/** Wordmark and current desk. On the combined site the wordmark is the way home. */
export function DeskNav() {
  if (!/\/registry\/(?:index\.html)?$/.test(window.location.pathname)) {
    return <div className="mast-nav"><span className="wordmark">ECHO</span><span className="mast-current" aria-current="page">Registry</span></div>
  }
  return (
    <nav aria-label="Desks" className="mast-nav no-print">
      <a className="wordmark" href="../">ECHO</a>
      <span className="mast-current" aria-current="page">Registry</span>
    </nav>
  )
}

/** A section under a hairline, with its heading. */
export function Box({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={`registry-block ${className}`}>
      <div className="heading mb-2">{label}</div>
      {children}
    </section>
  )
}
