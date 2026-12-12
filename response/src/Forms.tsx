import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { checkNote, reasonLimit, type Action } from './desk'
import { levelOf, placement, titleOf, type CaseFile, type Link } from './files'
import { blank, capacity, channels, impacts, limits, makeReport, validate, type Submission } from './records'
import { assess, destination, labels, mailbox, priorities, type Priority } from './rules'
import { checkWording, template, warningLimit } from './warning'

export function Dialog({ title, children, close }: { title: string, children: ReactNode, close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    const trigger = document.activeElement
    node.showModal()
    return () => {
      node.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
      <header className="row">
        <h2 id="dialog-title">{title}</h2>
        <span className="stamp">Fictional exercise</span>
        <button className="link" onClick={close}>Cancel</button>
      </header>
      <div className="content">{children}</div>
    </dialog>
  )
}

type Commit = (action: Action) => void

function Submit({ label, error }: { label: string, error?: string }) {
  return <div className="submit">
    <span role="status">{error}</span>
    <button className="btn primary" disabled={!!error}>{label}</button>
  </div>
}

export function Intake({ files, commit, full }: { files: CaseFile[], commit: Commit, full: boolean }) {
  const [input, setInput] = useState<Submission>(blank)
  const field = (key: keyof Submission) => ({
    value: input[key],
    onChange: (e: { target: { value: string } }) => setInput({ ...input, [key]: e.target.value }),
  })
  const error = validate(input)
  const suggestion = error ? undefined : placement(files, makeReport(input, 0, new Date(0)))
  if (full) return <p>The register holds {capacity} reports. Undo an addition or reset the exercise.</p>
  return (
    <form autoComplete="off" spellCheck={false} onSubmit={e => {
      e.preventDefault()
      if (!error) commit({ kind: 'add', input })
    }}>
      <p>Use fictional details only. Your report stays in this tab and the desk never opens links in it.</p>
      <div className="fields">
        <label className="field">Channel
          <select {...field('channel')}>{channels.map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="field">Reported staff action
          <select {...field('impact')}>{Object.entries(impacts).map(([id, value]) =>
            <option key={id} value={id}>{value}</option>)}</select>
        </label>
      </div>
      <label className="field">Subject (optional)
        <input {...field('subject')} />
      </label>
      <div className="fields">
        <label className="field">Sender mailbox (optional)
          <input {...field('sender')} />
          {input.sender && !mailbox(input.sender) && <span>Unrecognised. Kept as text only.</span>}
        </label>
        <label className="field">Destination host or URL (optional)
          <input {...field('destination')} />
          {input.destination && !destination(input.destination) && <span>Unrecognised. Kept as text only.</span>}
        </label>
      </div>
      <label className="field">Report text ({input.text.length} / {limits.text})
        <textarea rows={4} {...field('text')} />
      </label>
      {suggestion && <p className="machine grouping">{suggestion.target ? 'Add to ' + suggestion.target.id : 'New file'}. {suggestion.reason}</p>}
      <Submit label="File report" error={error} />
    </form>
  )
}

export type Decision =
  | { kind: 'split', reportId: string }
  | { kind: 'merge', fileId?: string }
  | { kind: 'rank' }

export function DecisionForm({ file, mode, links, commit }: {
  file: CaseFile, mode: Decision, links: Link[], commit: Commit
}) {
  const [note, setNote] = useState('')
  const [target, setTarget] = useState(mode.kind === 'merge' ? mode.fileId || links[0]?.file.id : '')
  const [level, setLevel] = useState<Priority | ''>(file.override?.level || '')
  const pair = links.find(l => l.file.id === target)
  const other = pair?.file
  const report = mode.kind === 'split' ? file.reports.find(r => r.id === mode.reportId) : undefined
  const after = report ? file.reports.filter(r => r !== report) : [...file.reports, ...other?.reports ?? []]
  const error = checkNote(note)
  function submit() {
    if (error) return
    if (mode.kind === 'split') commit({ ...mode, note })
    if (mode.kind === 'merge' && other) commit({ kind: 'merge', fileId: other.id, note })
    if (mode.kind === 'rank') commit({ kind: 'rank', level: level || undefined, note })
  }
  return (
    <form onSubmit={e => { e.preventDefault(); submit() }}>
      <p className="typed">{file.id} / {titleOf(file)}</p>
      {mode.kind === 'rank' && <>
        <label className="field">Analyst urgency
          <select value={level} onChange={e => setLevel(e.target.value as Priority | '')}>
            <option value="">Use rule suggestion ({assess(file.reports).level})</option>
            {priorities.map(p => <option key={p}>{p}</option>)}
          </select>
        </label>
        <p>Current urgency is {levelOf(file)}. Saving a decision withdraws local approval.</p>
      </>}
      {report && <>
        <div className="typed preview-text">{report.id} / {report.subject || '[subject not given]'}<br />{report.text}</div>
        <p className="machine grouping">After split / {file.id} keeps {after.length}. Suggested urgency {assess(after).level}.
          {' '}{report.id} opens a separate file at {assess([report]).level}.</p>
      </>}
      {mode.kind === 'merge' && pair && other && <>
        <label className="field">Merge into {file.id}
          <select value={target} onChange={e => setTarget(e.target.value)}>
            {links.map(({ file: f }) => <option key={f.id} value={f.id}>{f.id} / {titleOf(f)}</option>)}
          </select>
        </label>
        <p className="machine grouping">{pair.from.id} and {pair.to.id} / {pair.marks.map(m => labels[m]).join(', ') || 'No shared marks'}.
          {' '}After merge / {after.length} reports. Suggested urgency {assess(after).level}.</p>
        <p className="typed preview-text">{pair.to.id} / {pair.to.text}</p>
      </>}
      {mode.kind !== 'rank' && <p>These files will get fresh drafts and urgency suggestions. Existing edits and approvals can be recovered with Undo last.</p>}
      <label className="field">Reason for decision
        <textarea rows={2} value={note} spellCheck={false} maxLength={reasonLimit} onChange={e => setNote(e.target.value)} />
      </label>
      <Submit error={error} label={mode.kind === 'split' ? 'Split report' : mode.kind === 'merge' ? 'Merge files' : 'Save urgency'} />
    </form>
  )
}

export function EditForm({ file, commit }: { file: CaseFile, commit: Commit }) {
  const [text, setText] = useState(file.draft ?? template(file))
  const error = checkWording(file, text)
  return (
    <form onSubmit={e => { e.preventDefault(); if (!error) commit({ kind: 'edit', text }) }}>
      <label className="field">Staff warning ({text.length} / {warningLimit})
        <textarea value={text} rows={10} spellCheck={false} onChange={e => setText(e.target.value)} />
      </label>
      <p>The source list stays attached. A change withdraws local approval.</p>
      <button className="link" type="button" onClick={() => setText(template(file))}>Use machine draft</button>
      <Submit error={error} label="Save wording" />
    </form>
  )
}
