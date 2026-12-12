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

export function Banner({ custom = false }: { custom?: boolean }) {
  return <div className="stamp bg-desk px-4 py-1 text-body text-sheet">
    {custom ? 'Your case / Saved in this browser' : 'Fictional exercise / Northbridge example'}
  </div>
}

/** Keep the standalone demo usable when the other desks aren't installed beside it. */
export function DeskNav() {
  if (!/\/registry\/(?:index\.html)?$/.test(window.location.pathname)) return null
  // Only desks that are part of this build are listed. With Registry alone there is just the way home.
  const present = import.meta.env.VITE_DESKS?.split(',') ?? ['registry']
  const desks = ([['Response', 'response'], ['Registry', 'registry'], ['Check', 'check']] as const).filter(([, path]) => present.includes(path))
  return (
    <nav aria-label="Desks" className="no-print flex items-center gap-1 pr-4">
      <a className="btn btn-small" href="../">ECHO</a>
      {desks.length > 1 && desks.map(([name, path]) => name === 'Registry'
        ? <span key={name} className="btn btn-small btn-primary" aria-current="page">{name}</span>
        : <a key={name} className="btn btn-small" href={'../' + path + '/'}>{name}</a>)}
    </nav>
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
