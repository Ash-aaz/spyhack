import { useEffect, useRef, type ComponentType } from 'react'
import type { Check } from '../state/useCheck.ts'

type IntakeProps = { check: Check; onFiled: (id: string) => void; mode?: 'link' | 'media' }
// The text-only distribution does not ship the optional media reader.
const Intake = import.meta.glob<ComponentType<IntakeProps>>('./Intake.tsx', { eager: true, import: 'Intake' })['./Intake.tsx']

/** True when this build can read links, images and clips with the model. */
export const HAS_MEDIA = !!Intake

export function MediaIntake({ check, onFiled, mode }: IntakeProps) {
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  if (!Intake) return null
  // A late response must not create or select a report after its form has closed.
  const file: Check['file'] = (reports, label) => mounted.current ? check.file(reports, label) : []
  return <Intake check={{ ...check, file }} mode={mode} onFiled={id => { if (mounted.current && id) onFiled(id) }} />
}

/** The slim list of reports in this case, shown only when there is more than one. */
export function Register({ check, selected, onSelect }: { check: Check; selected?: string; onSelect: (id: string) => void }) {
  const { reports, excluded } = check.current.derived
  return (
    <nav aria-label="Reports in this case" className="no-print report-list">
      <ol>
        {reports.map((r) => {
          const out = excluded.has(r.id)
          return (
            <li key={r.id}>
              <button type="button" aria-current={r.id === selected || undefined} onClick={() => onSelect(r.id)}>
                <span className={out ? 'line-through' : ''}>{r.id}</span> {r.source.startsWith('[') ? '' : r.source}
                {out && <span className="pencil"> (excluded)</span>}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function SourceFields() {
  return (
    <details className="check-source">
      <summary>Source details</summary>
      <div>
        <label className="field"><span>Source name</span><input name="source" maxLength={200} /></label>
        <label className="field"><span>Address or URL</span><input name="url" maxLength={2048} /></label>
      </div>
    </details>
  )
}
