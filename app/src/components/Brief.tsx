import { useState } from 'react'
import { dtg } from '../engine/dtg'
import type { Echo } from '../state/useEcho'
import { Cited } from './common'

// Thin working version. COD-A owns this file (issue #4): replace the contents, keep the props.

export function Brief({ echo, onSelect }: { echo: Echo; onSelect: (id: string) => void }) {
  const { brief, draft, signature, approved, derived } = echo.current
  const c = echo.caseFile
  const [editing, setEditing] = useState<string | undefined>()
  const [text, setText] = useState('')
  const last = echo.entries[echo.entries.length - 1]
  const time = dtg(last?.at ?? derived.items[derived.items.length - 1].time)
  const lapsed = derived.approval && !approved

  return (
    <article className="p-4">
      <div className="stamp">Fictional exercise</div>
      <header className="typed mt-2 border-y border-ink py-2 uppercase">
        <div>{c.urgency}</div>
        <div>{time}</div>
        <div>FROM: {c.from}</div>
        <div>TO: {c.to}</div>
        <div>SUBJECT: {c.subject}</div>
        <div>Template brief</div>
      </header>

      <ol className="mt-3 flex flex-col gap-3">
        {brief.map((p, n) => (
          <li key={p.key}>
            <div className="flex items-baseline gap-3">
              <h3 className="heading">
                {n + 1}. {p.heading}
              </h3>
              {editing !== p.key && (
                <button type="button" className="link label no-print" onClick={() => { setEditing(p.key); setText(p.text) }}>
                  Edit
                </button>
              )}
              {p.edited && editing !== p.key && (
                <button type="button" className="link label no-print" onClick={() => echo.act({ kind: 'discard-edit', key: p.key, heading: p.heading })}>
                  Discard edit
                </button>
              )}
            </div>
            {editing === p.key ? (
              <div className="no-print">
                <label className="field mt-1">
                  <span>Analyst edit</span>
                  <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
                </label>
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    className="btn btn-small btn-primary"
                    onClick={() => {
                      const base = draft.find((d) => d.key === p.key)!.text
                      if (text.trim() && text.trim() !== p.text) echo.act({ kind: 'edit', key: p.key, heading: p.heading, text: text.trim(), base })
                      setEditing(undefined)
                    }}
                  >
                    Save edit
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setEditing(undefined)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className={`max-w-[72ch] whitespace-pre-wrap ${p.edited ? 'pencil' : 'typed'}`}>
                <Cited text={p.text} onSelect={onSelect} />
              </p>
            )}
            {p.stale && <p className="typed">[the template for this paragraph changed after the analyst's edit]</p>}
          </li>
        ))}
      </ol>

      <footer className="mt-4 border-t border-ink pt-2">
        {approved && derived.approval && (
          <p className="pencil">
            Approved {derived.approval.initials} {dtg(derived.approval.at)}.
          </p>
        )}
        {lapsed && <p className="typed">[approval withdrawn: the brief changed after it was approved]</p>}
        <div className="no-print mt-2 flex gap-2">
          <button type="button" className="btn btn-primary" disabled={approved} onClick={() => echo.act({ kind: 'approve', signature })}>
            {approved ? 'Brief approved' : 'Approve brief'}
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            Print brief
          </button>
        </div>
        <div className="stamp mt-3">Fictional exercise</div>
      </footer>
    </article>
  )
}
