import { useState } from 'react'
import { type CaseFile, type Link, titleOf } from './files'
import { impacts, type Report } from './records'
import { compare, labels, signals, type Mark } from './rules'

interface FileView {
  file: CaseFile
  inspect: (id: string) => void
  split: (id: string) => void
}

const fallback = '[not given]'
const columns: Mark[] = ['sender', 'destination', 'wording']
const names = { sender: 'Sender', destination: 'Host', wording: 'Wording' }

function matchValue(report: Report, key: Mark) {
  return key === 'wording' ? (report.subject || report.text) : signals(report)[key]
}

function Comparison({ file, inspect }: Pick<FileView, 'file' | 'inspect'>) {
  const [column, setColumn] = useState<Mark>('destination')
  const [anchor, ...rest] = file.reports
  const base = signals(anchor)
  const pairs = rest.map(report => ({ report, marks: compare(base, signals(report)) }))
  const same = pairs.filter(pair => pair.marks.includes(column))
  const value = matchValue(anchor, column)
  const eligible = compare(base, base).includes(column)
  const difference = pairs.filter(pair => !pair.marks.includes(column))
  return (
    <section className="proof">
      <div className="row">
        <h3>Matching fields</h3>
        <span className="label">Compare with <button className="link typed" onClick={() => inspect(anchor.id)}>{anchor.id}</button></span>
      </div>
      <div className="marks" role="group" aria-label="Compare a field">
        {columns.map(key => {
          const count = compare(base, base).includes(key) ? 1 + pairs.filter(p => p.marks.includes(key)).length : 0
          return (
            <button key={key} aria-pressed={column === key} onClick={() => setColumn(key)}>
              <span>{names[key]}</span>
              <span className="number">{count}<span> / {file.reports.length}</span></span>
            </button>
          )
        })}
      </div>
      <div className="match-strip">
        <div className="strip-value typed" dir="auto">{value || '[no recognised value]'}</div>
        <p className="machine">{!eligible
          ? `${anchor.id} has no comparable ${names[column].toLowerCase()}.`
          : column === 'wording'
            ? 'At least three words must match and account for two thirds of the distinct words in both reports combined.'
            : column === 'destination'
              ? 'Only the host name has to match. The rest of the address is ignored.'
              : 'The mailbox must match exactly, apart from capital letters in the domain.'}</p>
        {eligible && same.length > 0 && <div className="refs">
          <span className="label">Matches</span>
          {same.map(({ report }) => <button className="link typed" key={report.id} onClick={() => inspect(report.id)}>{report.id}</button>)}
        </div>}
        {eligible && difference.length > 0 && <div className="refs">
          <span className="label">Different or missing</span>
          {difference.map(({ report }) => <button className="link typed" key={report.id} onClick={() => inspect(report.id)}>{report.id}</button>)}
        </div>}
      </div>
    </section>
  )
}

export function Evidence({ file, inspect, links, merge, review, split }: FileView & {
  links: Link[], merge: (id?: string) => void, review: () => void
}) {
  const n = file.reports.length
  const [first] = file.reports
  const near = links.filter(l => l.marks.length > 0)
  return (
    <article className="evidence">
      <div className="content">
        <div className="row">
          <b className="typed">{file.id} / {n} {n === 1 ? 'report' : 'reports'}</b>
          <span className="label">First filed {first.time}</span>
        </div>
        <h2 className="file-title" dir="auto">{titleOf(file)}</h2>
        {file.grouping
          ? <p className="pencil grouping">Analyst grouping. {file.grouping}</p>
          : <p className="machine grouping">{n === 1
            ? 'This report is in its own file. Check whether another file describes the same event.'
            : 'Each pair of reports matches on at least two fields. Check that they describe the same event.'}</p>}
        {n > 1 && <Comparison file={file} inspect={inspect} />}
        <div className="register">
          <h3>Staff reports</h3>
          {file.reports.map(report => (
            <div key={report.id} className="report-row">
              <button className="report-link" onClick={() => inspect(report.id)}>
                <u className="typed">{report.id}</u>
                <span className="label">{report.channel}</span>
                <span>{impacts[report.impact]}</span>
              </button>
              {n > 1 && <button className="link" aria-label={'Split ' + report.id} onClick={() => split(report.id)}>Split</button>}
            </div>
          ))}
        </div>
        {near.length > 0 && <div className="possible">
          <h3 className="machine">Possible links</h3>
          {near.map(link => <button key={link.file.id} className="link machine" onClick={() => merge(link.file.id)}>
            {link.file.id} / {link.from.id} and {link.to.id} / {link.marks.map(mark => labels[mark]).join(', ')}
          </button>)}
        </div>}
      </div>
      <div className="actions">
        {links.length > 0 && <button className="btn" onClick={() => merge()}>Merge files</button>}
        <button className="btn primary" onClick={review}>Review warning</button>
      </div>
    </article>
  )
}

export function ReportSheet({ file, report, inspect, split }: FileView & { report: Report }) {
  const keys = signals(report)
  return (
    <article className="content">
      <div className="refs ruled">
        {file.reports.map(r => <button key={r.id} className="link typed" aria-current={report === r || undefined} onClick={() => inspect(r.id)}>{r.id}</button>)}
      </div>
      <div className="row">
        <h2 className="typed">{report.id} / {report.channel}</h2>
        <span className="typed">{report.time}</span>
      </div>
      <h2 className="file-title" dir="auto">{report.subject || '[subject not given]'}</h2>
      <dl className="details">
        <dt>Reported sender</dt><dd dir="auto">{report.sender || fallback}</dd>
        <dt>Destination</dt><dd dir="auto">{report.destination || fallback}</dd>
        <dt>Staff action</dt><dd>{impacts[report.impact]}</dd>
      </dl>
      <h3>Original report</h3>
      <p className="typed original" dir="auto">{report.text}</p>
      <p className="machine grouping">Compared sender / {keys.sender || '[unrecognised or missing]'}<br />
        Compared host / {keys.destination || '[unrecognised or missing]'}</p>
      {file.reports.length > 1 && <button className="btn" onClick={() => split(report.id)}>Split {report.id} into a new file</button>}
    </article>
  )
}
