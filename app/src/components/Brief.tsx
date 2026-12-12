import { useRef, useState } from 'react'
import { dtg } from '../engine/dtg'
import type { Echo } from '../state/useEcho'

interface BriefProps {
  echo: Echo
  onSelect: (id: string) => void
}

type Section = Echo['current']['brief'][number]
const evidencePattern = /\bE-\d{3,}\b/g

function ParagraphEditor({ paragraph, base, echo, close }: {
  paragraph: Section
  base: string
  echo: Echo
  close: () => void
}) {
  const [text, setText] = useState(paragraph.text)
  const missing = [...new Set(text.match(evidencePattern))].filter(id =>
    !echo.current.derived.items.some(item => item.id === id))
  const error = !text.trim() ? 'Enter a paragraph or use the template.'
    : missing.length ? 'Check missing records in the inbox — ' + missing.join(', ') : ''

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
        <textarea value={text} onChange={e => setText(e.target.value)} rows={5}
          aria-invalid={!!error} aria-describedby="edit-hint"
          onKeyDown={e => { if (e.key === 'Escape') close() }} />
      </label>
      <p id="edit-hint" className="label" role="status">
        {error || 'Keep evidence IDs in the text. Save before following a citation or leaving this tab.'}
      </p>
      <div className="cable-controls">
        <button type="submit" className="btn btn-primary" disabled={!!error}>
          {paragraph.stale ? 'Confirm revised wording' : 'Save edit'}
        </button>
        <button type="button" className="btn" onClick={close}>Cancel</button>
      </div>
    </form>
  )
}

export function Brief({ echo, onSelect }: BriefProps) {
  const { caseFile, current } = echo
  const { brief, draft, signature, derived } = current
  const { approval, items } = derived
  const [editing, setEditing] = useState<string>()
  const sheet = useRef<HTMLElement>(null)
  const stale = brief.some(p => p.stale)
  const records = new Map(items.map(i => [i.id, i]))
  const missing = brief.some(p => p.text.match(evidencePattern)?.some(id => !records.has(id)))
  const needsReview = stale || missing
  const approved = current.approved && !needsReview
  const date = approved && approval ? approval.at : echo.entries.at(-1)?.at ?? items.at(-1)?.time

  function citations(text: string) {
    return text.split(/(\bE-\d{3,}\b)/g).map((part, index) => {
      if (index % 2 === 0) return part
      const item = records.get(part)
      if (!item) return <strong key={index}>{part} [not in file]</strong>
      const label = part + ' / ' + item.source.name + (derived.excluded.has(part) ? ' / excluded' : '')
      return <button key={index} type="button" className="link" title={label}
        aria-label={'Open ' + label} disabled={!!editing} onClick={() => onSelect(part)}>{part}</button>
    })
  }

  function edit(key?: string) {
    const buttonId = 'edit-' + (key ?? editing)
    setEditing(key)
    requestAnimationFrame(() => {
      if (key) sheet.current?.querySelector('textarea')?.focus()
      else document.getElementById(buttonId)?.focus()
    })
  }

  return (
    <article className="registry-sheet box cable" ref={sheet} aria-label="Intelligence brief">
      <header>
        <div className="registry-bar">
          <h2 className="stamp">Fictional exercise</h2>
          <span>Template brief</span>
        </div>
        <div className="typed cable-routing">
          <div className="registry-bar"><strong>{caseFile.urgency}</strong>{date && <time dateTime={date}>{dtg(date)}</time>}</div>
          <div>FROM {caseFile.from} / TO {caseFile.to}</div>
          <div>SUBJECT {caseFile.subject}</div>
        </div>
      </header>
      <div className="registry-bar review-line" role="status">
        <span className="pencil">
          {needsReview ? 'Review required. Check the marked paragraphs before approval.'
            : approved && approval ? 'Approved by ' + approval.initials + ' / ' + dtg(approval.at)
            : approval ? 'Changed since approval. Review the revised brief.' : 'Awaiting analyst review'}
        </span>
        <div className="cable-controls no-print">
          <button type="button" className="link" disabled={!!editing}
            onClick={() => sheet.current?.querySelector<HTMLElement>('#action-paragraph')?.focus()}>Jump to next action</button>
          <button type="button" className="link" disabled={!!editing}
            onClick={() => window.print()}>Print brief</button>
        </div>
      </div>
      {brief.map((p, i) => {
        const base = draft[i].text
        const active = editing === p.key
        return (
          <section className="registry-section" key={p.key}>
            <div className="registry-bar">
              <h3 id={p.key + '-paragraph'} tabIndex={-1} className="heading">{i + 1}. {p.heading}</h3>
              <div className="cable-controls no-print">
                {p.edited && !active && <button type="button" className="link" disabled={!!editing}
                  aria-label={'Use template for ' + p.heading}
                  onClick={() => echo.act({ kind: 'discard-edit', key: p.key, heading: p.heading })}>
                  Use template
                </button>}
                {!active && <button type="button" className="btn btn-small" id={'edit-' + p.key}
                  aria-label={'Edit ' + p.heading} disabled={!!editing} onClick={() => edit(p.key)}>Edit</button>}
              </div>
            </div>
            {p.stale && (
              <div className="cable-difference">
                <strong>Evidence changed since this edit</strong>
                <p>Review your wording against the current template below.</p>
                <p className="typed record-text">{citations(base)}</p>
              </div>
            )}
            {p.edited && <span className="pencil">Analyst edit</span>}
            {active && <ParagraphEditor key={base} paragraph={p} base={base} echo={echo} close={() => edit()} />}
            <div className={'record-text ' + (active ? 'print-only ' : '') + (p.edited ? 'pencil' : 'typed')}>
              {p.text.split('\n').map((line, j) => {
                const confidence = p.key === 'confidence' && !p.edited ? current.assessment.findings[j]?.confidence : undefined
                return <p key={j} className={confidence ? confidence.by === 'analyst' ? 'pencil' : 'machine' : ''}>{citations(line)}</p>
              })}
            </div>
          </section>
        )
      })}
      <footer className="registry-section">
        {missing && <p role="alert">A cited record is missing. Correct its ID or restore the template before approval.</p>}
        {approved && approval
          ? <p className="pencil">Approved by {approval.initials} / {dtg(approval.at)}</p>
          : <div className="registry-bar no-print">
              <button type="button" className="btn btn-primary" disabled={needsReview || !!editing}
                onClick={() => echo.act({ kind: 'approve', signature })}>Approve brief</button>
              <span className="label">Approval is local. Nothing is sent.</span>
            </div>}
        <div className="stamp">Fictional exercise</div>
      </footer>
    </article>
  )
}
