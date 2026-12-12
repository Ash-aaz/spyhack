import type { ReactNode } from 'react'

/** Evidence ID as a link that selects the item. */
export function IdLink({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  return (
    <button type="button" className="link font-typed" onClick={() => onSelect(id)}>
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
  if (!ids.length) return <span className="typed">{empty}</span>
  return (
    <span className="typed">
      {ids.map((id, n) => (
        <span key={id}>
          {n > 0 && ' '}
          <IdLink id={id} onSelect={onSelect} />
        </span>
      ))}
    </span>
  )
}

export function Banner() {
  return <div className="stamp bg-desk px-4 py-1 text-body text-sheet">Fictional exercise</div>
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
