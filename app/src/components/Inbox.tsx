import { useLayoutEffect, useRef, useState } from 'react'
import { manualItem, reviewFields } from '../case'
import { isFirstHand } from '../engine/assess'
import { TYPE_WORDS, RELIABILITY_WORDS } from '../engine/dtg'
import type { Item, ItemType, Reliability, ReviewDecision } from '../engine/types'
import type { Echo } from '../state/useEcho'
import { messageHeading } from './messageHeading'

// Keep account syntax in the original record, out of the two-line preview.
function preview(text: string) {
  return text.replace(/^RT\s+@[^\s:]+:\s*/i, '')
    .replace(/(^|\s)@([\p{L}\p{N}_.-]+)/gu, (_, space, account: string) => space + account.replaceAll('_', ' '))
}

/** The register: one ruled line per item. */
export function Inbox({ echo, selected, onSelect }: { echo: Echo; selected?: string; onSelect: (id: string) => void }) {
  const { items, excluded } = echo.current.derived
  const [open, setOpen] = useState(false)
  const inbox = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    if (!selected) {
      inbox.current?.scrollTo({ top: 0 })
      return
    }
    inbox.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected, open])

  return (
    <aside className="no-print flex min-h-0 min-w-0 flex-col bg-folder">
      <div className="flex items-baseline justify-between border-b border-desk px-3 py-2">
        <h2 className="heading">Inbox</h2>
        <span className="label">{items.length} items</span>
      </div>
      {items.length === 0 && <p className="typed p-3">Inbox empty. Load a case to begin.</p>}
      <ol ref={inbox} className="min-h-0 flex-1 overflow-y-auto">
        {items.map((i) => {
          const current = i.id === selected
          const out = excluded.has(i.id)
          const { sender, subject } = messageHeading(i)
          return (
            <li key={i.id}>
              <button
                type="button"
                aria-current={current || undefined}
                onClick={() => onSelect(i.id)}
                className={`relative block w-full border-b border-desk px-3 py-2 text-left focus-visible:-outline-offset-3 ${current ? 'bg-ink text-sheet focus-visible:outline-sheet' : 'hover:bg-sheet'}`}
              >
                <span className="sr-only">{i.id} </span>
                <span className={`block truncate font-semibold ${out ? 'line-through' : ''}`}>{preview(sender)}</span>
                <span className="block truncate text-body">{preview(subject)}</span>
                {out && <span className="sr-only">Excluded from assessment</span>}
              </button>
            </li>
          )
        })}
      </ol>
      <div className="min-h-0 overflow-y-auto border-t border-desk p-2">
        <button type="button" className="btn btn-small w-full border-0 bg-transparent px-1 text-body underline underline-offset-4" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Close the record form' : 'Type a record'}
        </button>
        {open && <RecordForm echo={echo} onDone={() => setOpen(false)} />}
      </div>
    </aside>
  )
}

/** Lets the analyst, or a judge, file any record and watch the assessment respond. */
function RecordForm({ echo, onDone }: { echo: Echo; onDone: () => void }) {
  const [type, setType] = useState<ItemType>(echo.custom ? 'unknown' : 'internal')
  const [name, setName] = useState('')
  const [reliability, setReliability] = useState<Reliability>(echo.custom ? 'unknown' : 'F')
  const [text, setText] = useState('')
  const [review, setReview] = useState<NonNullable<Item['review']>>({})
  const [error, setError] = useState('')
  const questions = reviewFields(echo.caseFile, { type, text, review })

  // A decision applies only to the exact wording and source the analyst read.
  function resetReview() {
    setReview({})
    setError('')
  }

  const submit = () => {
    if ((!echo.custom && !name.trim()) || !text.trim()) {
      setError(echo.custom ? 'Enter the record text.' : 'Source and text are both needed. Fill them in and add the record again.')
      return
    }
    if (echo.custom && (text.length > 2000 || name.length > 100 || echo.current.derived.items.length >= 60)) {
      setError('Use up to 2,000 characters of text, 100 for the source and 60 records per case.')
      return
    }
    const item = manualItem(echo.caseFile, {
      type, source: { name: name.trim() || '[unknown]', reliability }, text,
      review: isFirstHand({ type }) ? review : undefined,
    }, echo.current.derived.items, new Date(), echo.issued)
    const decisions = questions.map(({ claim, choice }) => claim.short + ' / ' + choice.label)
    const label = [`a typed ${TYPE_WORDS[type]}`, ...decisions].join('. ')
    echo.act({ kind: 'add', items: [item], label })
    onDone()
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <label className="field">
        <span>Type</span>
        <select value={type} onChange={(e) => { setType(e.target.value as ItemType); resetReview() }}>
          {Object.entries(TYPE_WORDS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{echo.custom ? 'Source (optional)' : 'Source'}</span>
        <input value={name} onChange={(e) => { setName(e.target.value); resetReview() }} />
      </label>
      <label className="field">
        <span>Source reliability</span>
        <select value={reliability} onChange={(e) => { setReliability(e.target.value as Reliability); resetReview() }}>
          {Object.entries(RELIABILITY_WORDS).map(([k, v]) => (
            <option key={k} value={k}>
              {k !== 'unknown' && k + ', '}{v}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Text</span>
        <textarea rows={3} value={text} onChange={(e) => { setText(e.target.value); resetReview() }} />
      </label>
      {questions.length > 0 && (
        <p id="review-help" className="label py-1">Unverified claims stay on file and do not affect findings. Choose what this source establishes.</p>
      )}
      {questions.map(({ claim, options, choice }) => (
        <label key={claim.id} className="field bg-sheet">
          <span>{claim.short}</span>
          <select aria-label={claim.short} aria-describedby="review-help" value={choice.value}
            onChange={event => setReview({ ...review, [claim.id]: event.target.value as ReviewDecision })}>
            {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      ))}
      {error && <p role="alert" className="label bg-sheet p-1">{error}</p>}
      <button type="button" className="btn btn-primary" onClick={submit}>
        Add record
      </button>
    </div>
  )
}
