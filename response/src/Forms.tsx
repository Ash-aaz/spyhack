import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { checkNote, reasonLimit, type Action, type Decision } from './desk'
import { levelOf, linkReason, mergeReports, placement, splitReports, titleOf, type CaseFile, type Link } from './files'
import { blank, capacity, channels, impacts, limits, validate, type Submission } from './records'
import { assess, destination, priorities, senderKey } from './rules'
import { checkWording, template, warningLimit, warningText } from './warning'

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
  if (full) return <p>The register holds {capacity} reports. Undo an addition or reset the exercise.</p>
  const error = validate(input)
  const suggestion = error ? undefined : placement(files, input)
  return (
    <form autoComplete="off" spellCheck={false} onSubmit={e => {
      e.preventDefault()
      if (!error) commit({ kind: 'add', input })
    }}>
      <p>Use fictional details only. The desk never visits reported links. Ask Gemini shares report text with Google.</p>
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
        <label className="field">Sender mailbox or phone (optional)
          <input {...field('sender')} />
          {input.sender && !senderKey(input.sender) && <span>Unrecognised. Kept as text only.</span>}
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

const submitLabel = { split: 'Split report', merge: 'Merge files', rank: 'Save urgency' }

function DecisionFields({ file, decision, links, change }: {
  file: CaseFile, decision: Decision, links: Link[], change: (value: Decision) => void
}) {
  switch (decision.kind) {
    case 'rank':
      return <>
        <label className="field">Analyst urgency
          <select value={decision.level ?? ''} onChange={e =>
            change({ kind: 'rank', level: priorities.find(level => level === e.target.value) })}>
            <option value="">Use rule suggestion ({assess(file.reports).level})</option>
            {priorities.map(p => <option key={p}>{p}</option>)}
          </select>
        </label>
        <p>Current urgency is {levelOf(file)}. Saving a decision withdraws local approval.</p>
      </>
    case 'split': {
      const { report, remaining } = splitReports(file, decision.reportId)
      return <>
        <div className="typed preview-text">{report.id} / {report.subject || '[subject not given]'}<br />{report.text}</div>
        <p className="machine grouping">After split / {file.id} keeps {remaining.length}. Suggested urgency {assess(remaining).level}.
          {' '}{report.id} opens a separate file at {assess([report]).level}.</p>
      </>
    }
    case 'merge': {
      const pair = links.find(link => link.file.id === decision.fileId)
      if (!pair) throw new Error('Choose a file from the current queue.')
      const reports = mergeReports(file, pair.file)
      return <>
        <label className="field">Merge into {file.id}
          <select value={decision.fileId} onChange={e => change({ kind: 'merge', fileId: e.target.value })}>
            {links.map(({ file: f }) => <option key={f.id} value={f.id}>{f.id} / {titleOf(f)}</option>)}
          </select>
        </label>
        <p className="machine grouping">{pair.from.id} and {pair.to.id} / {linkReason(pair)}.
          {' '}After merge / {reports.length} reports. Suggested urgency {assess(reports).level}.</p>
        <p className="typed preview-text">{pair.from.id} / {pair.from.text}</p>
        <p className="typed preview-text">{pair.to.id} / {pair.to.text}</p>
      </>
    }
  }
}

export function DecisionForm({ file, mode, links, commit }: {
  file: CaseFile, mode: Decision, links: Link[], commit: Commit
}) {
  const [decision, setDecision] = useState(mode)
  const [note, setNote] = useState('')
  const error = checkNote(note)
  return (
    <form onSubmit={e => {
      e.preventDefault()
      if (!error) commit({ ...decision, note })
    }}>
      <p className="typed">{file.id} / {titleOf(file)}</p>
      <DecisionFields file={file} decision={decision} links={links} change={setDecision} />
      {decision.kind !== 'rank' && <p>These files will get fresh drafts and urgency suggestions. Existing edits and approvals can be recovered with Undo last.</p>}
      <label className="field">Reason for decision
        <textarea rows={2} value={note} spellCheck={false} maxLength={reasonLimit} onChange={e => setNote(e.target.value)} />
      </label>
      <Submit error={error} label={submitLabel[decision.kind]} />
    </form>
  )
}

export function EditForm({ file, commit }: { file: CaseFile, commit: Commit }) {
  const [text, setText] = useState(() => warningText(file))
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
