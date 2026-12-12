import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { rebuildClaims, serializeCase, type CustomInput } from '../case/custom'
import type { Echo } from '../state/useEcho'
import './case-dialog.css'

export type Claims = NonNullable<CustomInput['claims']>

function cleanClaims(claims: Claims): Claims {
  return claims.map(c => ({ name: c.name.trim(), terms: c.terms.map(t => t.trim()).filter(Boolean) }))
}

export function CaseModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    heading.current?.focus()
    return () => modal.close()
  }, [])

  return (
    <dialog className="case-dialog no-print" ref={dialog} aria-labelledby="case-title"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header>
        <h2 id="case-title" className="heading" tabIndex={-1} ref={heading}>{title}</h2>
        <button type="button" className="link" onClick={onClose}>Close</button>
      </header>
      {children}
    </dialog>
  )
}

export function CaseError({ message }: { message: string }) {
  const warning = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => { if (message) warning.current?.focus() }, [message])
  return message ? <p ref={warning} className="case-error" role="alert" tabIndex={-1}>{message}</p> : null
}

export function Decision({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <label className="field"><span>Decision</span>
      <textarea rows={2} maxLength={200} placeholder="What do these records establish?"
        value={value} onChange={e => onChange(e.target.value)} />
    </label>
  )
}

export function ClaimFields({ claims, onChange }: { claims: Claims; onChange: (claims: Claims) => void }) {
  function change(i: number, patch: Partial<Claims[number]>) {
    onChange(claims.map((c, n) => n === i ? { ...c, ...patch } : c))
  }
  return (
    <div className="case-claims">
      <p>Leave claims empty to trace all records. Each claim matches any one of its phrases, up to eight per claim.</p>
      {claims.map((claim, i) => (
        <fieldset key={i}>
          <legend>Claim {i + 1}</legend>
          <div className="case-claim">
            <label className="field"><span>Claim name</span>
              <input maxLength={72} value={claim.name} onChange={e => change(i, { name: e.target.value })} />
            </label>
            <label className="field"><span>Search phrases (one per line)</span>
              <textarea rows={2} value={claim.terms.join('\n')} onChange={e => change(i, { terms: e.target.value.split('\n') })} />
            </label>
            <button type="button" className="link" onClick={() => onChange(claims.filter((_, n) => n !== i))}>Remove claim {i + 1}</button>
          </div>
        </fieldset>
      ))}
      {claims.length < 3 && <button type="button" className="link" onClick={() =>
        onChange([...claims, { name: '', terms: [''] }])}>Add claim</button>}
    </div>
  )
}

export function EditClaims({ echo, onClose, onSaved }: { echo: Echo; onClose: () => void; onSaved: () => void }) {
  const [original] = useState(() => serializeCase(echo.caseFile))
  const [question, setQuestion] = useState(original.question ?? '')
  const [claims, setClaims] = useState<Claims>(original.claims ?? [])
  const [error, setError] = useState('')
  const same = (q: string, c: Claims) => q === original.question && JSON.stringify(c) === JSON.stringify(original.claims)

  function save() {
    let next: CustomInput
    try {
      const rebuilt = rebuildClaims(echo.caseFile, cleanClaims(claims), question)
      next = serializeCase(rebuilt)
    } catch (err) {
      return setError(err instanceof Error ? err.message : 'Check the decision and claims.')
    }
    const q = next.question ?? ''
    const updated = next.claims ?? []
    if (same(q, updated)) return onClose()
    echo.act({ kind: 'claims', question: q, claims: updated })
    onSaved()
  }

  return (
    <CaseModal title="Edit claims" onClose={onClose}>
      <form autoComplete="off" onSubmit={event => { event.preventDefault(); save() }} onInput={() => setError('')}>
        <Decision value={question} onChange={setQuestion} />
        <ClaimFields claims={claims} onChange={value => { setClaims(value); setError('') }} />
        <p>Saving changes resets support reviews, confidence and approval. Your evidence and draft wording stay in the case.</p>
        <CaseError message={error} />
        <footer><button type="submit" className="btn btn-primary" disabled={same(question.trim(), cleanClaims(claims))}>Save changes</button></footer>
      </form>
    </CaseModal>
  )
}
