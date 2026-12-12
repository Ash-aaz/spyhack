import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { askAnalyst, createNote, localReply, type Reply, type Turn } from '../case/analyst'
import type { Echo } from '../state/useEcho'
import { citationPattern } from '../state/log'
import { IdLink } from './common'
import './analyst-chat.css'

interface Props {
  echo: Echo
  selected?: string
  claimId: string
  onSelect: (id: string) => void
}

function Answer({ reply, echo, onSelect }: { reply: Reply; echo: Echo; onSelect: Props['onSelect'] }) {
  const records = echo.current.derived.items
  return <div className="analyst-answer">
    <strong className="label">{reply.local ? 'Local case notes / ' + reply.local : 'Gemini / Check against the records'}</strong>
    <p>{reply.answer.split(citationPattern).map((part, index) =>
      index % 2 && records.some(i => i.id === part)
        ? <IdLink key={index} id={part} onSelect={onSelect} /> : part)}</p>
    {reply.citations.map(({ id, quote }) => <details key={id}>
      <summary><span className="font-typed">{id}</span> {records.find(i => i.id === id)?.source.name}</summary>
      <blockquote>“{quote}”</blockquote>
      <button type="button" className="link" onClick={() => onSelect(id)}>Open {id}</button>
    </details>)}
  </div>
}

/** A conversation lives only in this case tab. Only a confirmed user note enters the log. */
export function AnalystChat({ echo, claimId, selected, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [history, setHistory] = useState<{ revision: number; turns: Turn[] }>()
  const [pending, setPending] = useState<{ revision: number; question: string }>()
  const [note, setNote] = useState<{ text: string; source: string; fromDraft: boolean }>()
  const [filed, setFiled] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const source = useRef<HTMLInputElement>(null)
  const feed = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController | null>(null)
  const revision = echo.entries.length
  const turns = history?.revision === revision ? history.turns : []
  const waiting = pending?.revision === revision ? pending.question : undefined
  const items = echo.current.derived.items
  const desk = { view: echo.current, selected, claimId, log: echo.lines.map(line => line.text) }
  const offline = location.protocol === 'file:' || !navigator.onLine
  const full = echo.custom && items.length >= 60
  const prompts = [
    echo.custom ? 'What does the evidence establish?' : 'Is the portal breach confirmed?',
    'What should I check next?',
    selected && items.some(i => i.id === selected) ? 'What does ' + selected + ' tell us?' : 'Which gaps are still open?',
  ]
  const filing = !!note

  useEffect(() => () => {
    request.current?.abort()
    request.current = null
  }, [revision])
  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  useLayoutEffect(() => {
    if (!open) return
    if (filing) source.current?.focus({ preventScroll: true })
    else input.current?.focus({ preventScroll: true })
  }, [open, filing])
  useLayoutEffect(() => {
    if (open && feed.current) {
      const last = feed.current.lastElementChild
      if (last instanceof HTMLElement) feed.current.scrollTop = last.offsetTop - 8
    }
  }, [open, pending, history, filing])

  function close() {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }
  function inspect(id: string) {
    close()
    onSelect(id)
  }
  function clear() {
    request.current?.abort()
    request.current = null
    setPending(undefined)
    setHistory(undefined)
    setFiled(undefined)
    setText('')
    input.current?.focus()
  }
  function record(question: string, reply: Reply) {
    setHistory({ revision, turns: [...turns, { question, reply }].slice(-10) })
    setPending(undefined)
    request.current = null
  }
  async function send() {
    if (!text.trim() || request.current) return
    const question = text
    setText('')
    setFiled(undefined)
    input.current?.focus({ preventScroll: true })
    if (offline) return record(question, localReply(desk, question, 'Offline'))
    const ctl = new AbortController()
    request.current = ctl
    setPending({ revision, question })
    const timer = window.setTimeout(() => ctl.abort(), 10500)
    try {
      const reply = await askAnalyst(desk, question, turns, ctl.signal)
      if (request.current === ctl) record(question, reply)
    } finally {
      window.clearTimeout(timer)
    }
  }
  function file() {
    if (!note || !note.source.trim() || !note.text.trim() || full) return
    const item = createNote(echo.current, note.text, note.source, echo.issued, new Date())
    echo.act({ kind: 'add', items: [item], label: 'an unverified field note from the analyst chat' })
    if (note.fromDraft) setText('')
    setHistory(undefined)
    setFiled(item.id)
    setNote(undefined)
  }

  return <div ref={root} className="registry-chat no-print" onKeyDown={e => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      if (note) setNote(undefined)
      else close()
    }
  }}>
    <button type="button" className="chat-launch" ref={launcher} aria-expanded={open} aria-controls="analyst-chat"
      onClick={() => setOpen(!open)}>Ask the analyst</button>
    <section id="analyst-chat" aria-label="Duty analyst" hidden={!open}>
      <header>
        <div>
          <h2 className="heading">Duty analyst</h2>
          <p className="label">{echo.active.name} / {items.length} records</p>
        </div>
        {!filing && (history || text || pending || filed) && <button type="button" className="link" onClick={clear}>Clear chat</button>}
        <button type="button" className="btn" onClick={close}>Close</button>
      </header>
      {note ? <form className="chat-note" onSubmit={e => { e.preventDefault(); file() }}>
        <h3 className="heading">Review field note</h3>
        <label className="field">
          <span>Who supplied this information?</span>
          <input ref={source} required maxLength={100} autoComplete="off" value={note.source}
            onChange={e => setNote({ ...note, source: e.target.value })} />
        </label>
        <label className="field">
          <span>Original wording</span>
          <textarea required rows={4} maxLength={1200} value={note.text}
            onChange={e => setNote({ ...note, text: e.target.value })} />
        </label>
        <p>This adds an unverified internal report to {echo.active.name}. Review it in Item before using it as evidence. You can undo it in the analyst log.</p>
        <div className="chat-actions">
          <button type="button" className="link" onClick={() => setNote(undefined)}>Cancel</button>
          <button className="btn btn-primary" disabled={full || !note.source.trim() || !note.text.trim()}>File unverified</button>
        </div>
      </form> : <>
        <div className="chat-feed" role="log" aria-label="Conversation" ref={feed}>
          {!turns.length && !waiting && <div className="chat-start">
            {filed && items.some(i => i.id === filed) && <p className="pencil">Filed <IdLink id={filed} onSelect={inspect} /> for review. Undo in the analyst log.</p>}
            {history && history.revision !== revision && <p className="label">The case changed. Ask again for a current answer.</p>}
            <h3>What do you need to know?</h3>
            {prompts.map(prompt => <button type="button" key={prompt} onClick={() => {
              setText(prompt)
              input.current?.focus({ preventScroll: true })
            }}>{prompt}</button>)}
          </div>}
          {turns.map(({ question, reply }, i) => <div className="chat-turn" key={i}>
            <p className="chat-question pencil">{question}</p>
            {!full && <button type="button" className="link" onClick={() => setNote({ text: question, source: '', fromDraft: false })}>File as report</button>}
            <Answer reply={reply} echo={echo} onSelect={inspect} />
          </div>)}
          {waiting && <div className="chat-turn">
            <p className="chat-question pencil">{waiting}</p>
            <p className="machine">Checking the case with Gemini…</p>
            <button type="button" className="link" onClick={() => {
              request.current?.abort()
              record(waiting, localReply(desk, waiting, 'Stopped Gemini'))
            }}>Show local notes now</button>
          </div>}
        </div>
        <form className="chat-composer" onSubmit={e => { e.preventDefault(); void send() }}>
          <p className="label" id="analyst-sharing">{offline ? 'Offline. Answers use this case’s local findings.'
            : 'Ask Gemini shares eligible records, sources, findings, recent log and chat with Google. Use fictional or public data only.'}</p>
          <textarea ref={input} rows={2} value={text} maxLength={1200} aria-label="Ask about this case" aria-describedby="analyst-sharing"
            placeholder="Ask a question or enter a field note" onChange={e => setText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send()
              }
            }} />
          <div className="chat-actions">
            {full ? <span className="label">Case full (60 records)</span> :
              <button type="button" className="link" disabled={!text.trim() || !!waiting}
                onClick={() => setNote({ text, source: '', fromDraft: true })}>File locally</button>}
            <button className="btn btn-primary" disabled={!text.trim() || !!waiting}>{offline ? 'Show case notes' : 'Ask Gemini'}</button>
          </div>
        </form>
      </>}
    </section>
  </div>
}
