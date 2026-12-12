import { useEffect, useRef } from 'react'
import { dtg } from '../engine/dtg'
import { checkCitations, citationPattern } from '../state/log'
import { downloadBrief } from '../state/handover'
import type { Echo } from '../state/useEcho'

interface BriefProps {
  echo: Echo
  onSelect: (id: string) => void
}

type Section = Echo['current']['brief'][number]

function ParagraphEditor({ paragraph, base, stale, echo, close }: {
  paragraph: Section
  base: string
  stale: boolean
  echo: Echo
  close: () => void
}) {
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { field.current?.focus() }, [])
  const pending = echo.pendingEdit
  if (!pending) return null
  const { text } = pending
  const { missing, excluded, unverified } = checkCitations(echo.current.derived, [{ key: paragraph.key, text, template: base }])
  const error = !text.trim() ? 'Enter a paragraph or use the template.'
    : missing.length ? 'Check the ID for ' + missing.join(', ') + ' in the inbox.'
    : excluded.length ? 'Restore ' + excluded.join(', ') + ' or remove the citation.'
    : unverified.length ? 'Review ' + unverified.join(', ') + ' in Item, or cite it in Gaps while unverified.' : ''

  return (
    <form className="no-print cable-editor" onSubmit={event => {
      event.preventDefault()
      if (error) return
      const { key, heading } = paragraph
      if (text.trim() === base) {
        if (paragraph.edited) echo.act({ kind: 'discard-edit', key, heading })
      } else if (paragraph.stale || text.trim() !== paragraph.text) {
        echo.act({ kind: 'edit', key, heading, text: text.trim(), base })
      }
      close()
    }}>
      <label className="field">
        <span>Analyst wording / {paragraph.heading}</span>
        <textarea ref={field} value={text} onChange={e => echo.setPendingEdit({ ...pending, text: e.target.value })} rows={5}
          aria-invalid={!!error} aria-describedby="edit-hint"
          onKeyDown={e => { if (e.key === 'Escape') close() }} />
      </label>
      <p id="edit-hint" className="label" role="status">
        {error || 'Keep evidence IDs in the text. You can switch tabs while editing, but save before leaving this desk.'}
      </p>
      <div className="cable-controls">
        <button type="submit" className="btn btn-primary" disabled={!!error}>
          {stale ? 'Confirm revised wording' : 'Save edit'}
        </button>
        <button type="button" className="btn border-0 bg-transparent underline underline-offset-4" onClick={close}>Cancel</button>
      </div>
    </form>
  )
}

export function Brief({ echo, onSelect }: BriefProps) {
  const { caseFile, current, pendingEdit, setPendingEdit } = echo
  const { brief, draft, signature, derived, review } = current
  const { approval, items } = derived
  const editing = pendingEdit?.key
  const sheet = useRef<HTMLElement>(null)
  const records = new Map(items.map(i => [i.id, i]))
  const approved = current.approved && !editing
  const date = approved && approval ? approval.at : echo.entries.at(-1)?.at ?? items.at(-1)?.time

  function citations(text: string, edited = false) {
    return text.split(citationPattern).map((part, index) => {
      if (index % 2 === 0) return part
      const item = records.get(part)
      if (!item) return <strong key={index}>{part} [not in file]</strong>
      const excluded = derived.excluded.has(part)
      const unverified = derived.unverified.has(part)
      const label = part + ' / ' + item.source.name + (excluded ? ' / excluded' : unverified ? ' / unverified' : '')
      return <button key={index} type="button" className="link" title={label}
        aria-label={'Open ' + label} onClick={() => onSelect(part)}>
        {part}{edited && excluded ? ' [excluded]' : unverified ? ' [unverified]' : ''}
      </button>
    })
  }

  function close() {
    setPendingEdit(undefined)
    requestAnimationFrame(() => document.getElementById('edit-' + editing)?.focus())
  }

  return (
    <article className="registry-sheet box cable border-0" ref={sheet} aria-label="Intelligence brief">
      <header>
        <div className="registry-bar">
          <h2 className="stamp">{echo.custom ? echo.active.name : 'Fictional exercise'}</h2>
          <span>Template brief</span>
        </div>
        <div className="typed cable-routing border-desk print:border-ink">
          <div className="registry-bar"><strong>{caseFile.urgency}</strong>{date && <time dateTime={date}>{dtg(date)}</time>}</div>
          <div>FROM {caseFile.from} / TO {caseFile.to}</div>
          <div>SUBJECT {caseFile.subject}</div>
        </div>
      </header>
      <div className="registry-bar review-line" role="status">
        <span className="pencil">
          {editing ? 'Edit in progress. Only the saved wording appears in print.'
            : review.required ? 'Review required. Check the marked paragraphs before approval.'
            : approved && approval ? 'Approved by ' + approval.initials + ' / ' + dtg(approval.at)
            : approval ? 'Changed since approval. Review the revised brief.' : 'Awaiting analyst review'}
        </span>
        <div className="cable-controls no-print gap-x-5 gap-y-2">
          <button type="button" className="link" disabled={!!editing}
            onClick={() => sheet.current?.querySelector<HTMLElement>('#action-paragraph')?.focus()}>Jump to next action</button>
          <button type="button" className="link" disabled={!!editing}
            onClick={() => window.print()}>Print brief</button>
          <button type="button" className="link" disabled={!!editing}
            title="Includes all records and the analyst log as a text file"
            onClick={() => downloadBrief(echo.active.name, current, echo.entries)}>Download brief and evidence</button>
        </div>
      </div>
      {brief.map((p, i) => {
        const base = draft[i].text
        const active = pendingEdit?.key === p.key
        const stale = p.stale || (active && pendingEdit.base !== base)
        return (
          <section className="registry-section border-desk print:border-ink" key={p.key}>
            <div className="registry-bar">
              <h3 id={p.key + '-paragraph'} tabIndex={-1} className="heading">{i + 1}. {p.heading}</h3>
              <div className="cable-controls no-print">
                {p.edited && !active && <button type="button" className="link" disabled={!!editing}
                  aria-label={'Use template for ' + p.heading}
                  onClick={() => echo.act({ kind: 'discard-edit', key: p.key, heading: p.heading })}>
                  Use template
                </button>}
                {!active && <button type="button" className="btn btn-small border-0 bg-transparent text-body underline-offset-4 enabled:underline disabled:text-desk" id={'edit-' + p.key}
                  aria-label={'Edit ' + p.heading} disabled={!!editing}
                  onClick={() => setPendingEdit({ key: p.key, text: p.text, base })}>Edit</button>}
              </div>
            </div>
            {stale && (
              <div className="cable-difference">
                <strong>Evidence changed since this edit</strong>
                <p>Review your wording against the current template below.</p>
                <p className="typed record-text">{citations(base)}</p>
              </div>
            )}
            {p.edited && <span className="pencil">Analyst edit</span>}
            {active && <ParagraphEditor paragraph={p} base={base} stale={stale} echo={echo} close={close} />}
            <div className={'record-text ' + (active ? 'print-only ' : '') + (p.edited ? 'pencil' : 'typed')}>
              {p.text.split('\n').map((line, j) => {
                const confidence = p.key === 'confidence' && !p.edited ? current.assessment.findings[j]?.confidence : undefined
                return <p key={j} className={confidence ? confidence.by === 'analyst' ? 'pencil' : 'machine' : ''}>{citations(line, p.edited)}</p>
              })}
            </div>
          </section>
        )
      })}
      <footer className="registry-section border-desk print:border-ink">
        {review.missing.length > 0 && <p role="alert">A cited record is missing. Correct its ID or restore the template before approval.</p>}
        {review.excluded.length > 0 && <p role="alert">Restore the excluded records or remove their citations before approval.</p>}
        {review.unverified.length > 0 && <p role="alert">Review {review.unverified.join(', ')} in Item or move unverified citations to Gaps before approval.</p>}
        {approved && approval
          ? <p className="pencil">Approved by {approval.initials} / {dtg(approval.at)}</p>
          : <div className="registry-bar no-print">
              <button type="button" className="btn btn-primary" disabled={review.required || !!editing}
                onClick={() => echo.act({ kind: 'approve', signature })}>Approve brief</button>
              <span className="label">Approval is local. Nothing is sent.</span>
            </div>}
        <div className="stamp">{echo.custom ? echo.active.name : 'Fictional exercise'}</div>
      </footer>
    </article>
  )
}
