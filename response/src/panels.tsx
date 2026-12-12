import { useState } from 'react'
import { total, type Desk } from './desk'
import { levelOf, rank, titleOf, type CaseFile } from './files'
import { assess } from './rules'

interface FileProps {
  file: CaseFile
  choose: (id: string) => void
}

function Level({ file }: { file: CaseFile }) {
  return <span className={file.override ? 'pencil' : 'rule-stamp'}>{levelOf(file)}</span>
}

export function Queue({ desk, choose }: { desk: Desk, choose: FileProps['choose'] }) {
  const [volume, setVolume] = useState(false)
  return (
    <aside className="queue" aria-label="Report queue">
      <div className="queue-head">
        <div className="row">
          <h2>Report queue</h2>
          <span className="typed">{total(desk.files)} reports</span>
        </div>
        <div className="row">
          <span>{desk.files.length} files</span>
          <div className="switch" role="group" aria-label="Order files by">
            <button aria-pressed={!volume} onClick={() => setVolume(false)}>Urgency</button>
            <button aria-pressed={volume} onClick={() => setVolume(true)}>Volume</button>
          </div>
        </div>
      </div>
      <ol className="scroll">
        {rank(desk.files, volume).map(file => (
          <li key={file.id}>
            <button className="queue-line" aria-current={file.id === desk.selected || undefined}
              onClick={() => choose(file.id)}>
              <span className="row">
                <b className="typed">{file.id}</b>
                <Level file={file} />
              </span>
              <b className="number" aria-label={file.reports.length + ' reports'}>{file.reports.length}</b>
              <span className="cut" title={titleOf(file)} dir="auto">{titleOf(file)}</span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  )
}

function First({ file, choose, label }: FileProps & { label: string }) {
  const reason = assess(file.reports)
  const count = file.reports.length
  return (
    <button className="first" onClick={() => choose(file.id)}>
      <span className="number">{count}</span>
      <span className="first-text">
        <span className="row"><strong>{label}</strong><u className="typed">{file.id}</u></span>
        <span className={file.override ? 'pencil cut' : 'machine cut'}>
          {file.override?.note ?? reason.text}
        </span>
      </span>
    </button>
  )
}

interface FindingsProps extends FileProps {
  desk: Desk
  inspect: (id: string) => void
  adjust: () => void
  undo: () => void
}

export function Findings({ file, choose, desk, inspect, adjust, undo }: FindingsProps) {
  const first = rank(desk.files)[0]
  const largest = rank(desk.files, true)[0]
  const decision = assess(file.reports)
  const undone = new Set(desk.log.map(e => e.undoOf))
  return (
    <aside className="findings scroll" aria-label="Decisions">
      <section className="paper comparison">
        <div className="row ruled"><h2>Queue comparison</h2><span className="label">Reports</span></div>
        <First file={first} choose={choose} label="Review first" />
        <First file={largest} choose={choose} label="Most reported" />
      </section>
      <section className="paper decision">
        <div className="row ruled">
          <h2>{file.id} urgency</h2>
          <button className="link" onClick={adjust}>Change urgency</button>
        </div>
        <div className="decision-body">
          {file.override && <div className="pencil override">Analyst set {file.override.level}. {file.override.note}</div>}
          <div className="machine">
            <div className="cluster">
              <strong className="stamp decision-level">{decision.level}</strong>
              <span className="label">Rule suggestion</span>
            </div>
            <p><button className="link typed" onClick={() => inspect(decision.report.id)}>{decision.report.id}</button>
              {' '}{decision.text}. {decision.cue}.</p>
          </div>
          <p className="label">More reports do not raise urgency. The desk cannot verify the sender or the message.</p>
        </div>
      </section>
      <section className="paper log">
        <div className="row ruled">
          <h2>Analyst log</h2>
          {desk.history.length > 0 && <button className="link" onClick={undo}>Undo last</button>}
        </div>
        {desk.log.length === 0
          ? <p className="pencil">AJ. Exercise opened for review.</p>
          : <ol>{[...desk.log].reverse().map(entry => (
            <li key={entry.n} className="pencil">
              <span className="label">AJ / {entry.when} / {entry.n}</span>
              <span className={undone.has(entry.n) ? 'struck' : ''}>{entry.text}</span>
            </li>
          ))}</ol>}
      </section>
    </aside>
  )
}
