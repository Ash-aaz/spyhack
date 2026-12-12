import { useState } from 'react'
import { type CaseFile, type Link, linkKey, linkReason, titleOf } from './files'
import { impacts, type Report } from './records'
import { ReportRefs } from './ReportRefs'
import { compare, signals, type Mark } from './rules'

interface FileView {
  file: CaseFile
  inspect: (id: string) => void
  split: (id: string) => void
}

const fallback = '[not given]'
const columns = [
  { key: 'sender', name: 'Sender', hint: 'Matching ignores capital letters in mailboxes and spacing or punctuation in phone numbers.' },
  { key: 'destination', name: 'Host', hint: 'Only the host name has to match. The rest of the address is ignored.' },
  { key: 'wording', name: 'Wording', hint: 'At least three words must match and account for two thirds of the distinct words in both reports combined.' },
] as const

function Comparison({ file, inspect }: Pick<FileView, 'file' | 'inspect'>) {
  const [column, setColumn] = useState<typeof columns[number]>(columns[1])
  const [anchor, ...rest] = file.reports
  const base = signals(anchor)
  const available = compare(base, base)
  const pairs = rest.map(report => ({ id: report.id, marks: compare(base, signals(report)) }))
  const matches = (key: Mark) => pairs.filter(pair => pair.marks.includes(key))
  const eligible = available.includes(column.key)
  const value = column.key === 'wording' ? anchor.subject || anchor.text : base[column.key]
  return (
    <section className="proof">
      <div className="row">
        <h3>Matching fields</h3>
        <span className="label">Compare with <button className="link typed" onClick={() => inspect(anchor.id)}>{anchor.id}</button></span>
      </div>
      <div className="marks" role="group" aria-label="Compare a field">
        {columns.map(field => {
          const count = available.includes(field.key) ? 1 + matches(field.key).length : 0
          return (
            <button key={field.key} aria-pressed={column === field} onClick={() => setColumn(field)}>
              <span>{field.name}</span>
              <span className="number">{count}<span> / {file.reports.length}</span></span>
            </button>
          )
        })}
      </div>
      <div className="match-strip">
        <div className="strip-value typed" dir="auto">{value || '[no recognised value]'}</div>
        <p className="machine">{eligible ? column.hint : `${anchor.id} has no comparable ${column.name.toLowerCase()}.`}</p>
        {eligible && <>
          <ReportRefs label="Matches" inspect={inspect} ids={matches(column.key).map(p => p.id)} />
          <ReportRefs label="Different or missing" inspect={inspect}
            ids={pairs.filter(p => !p.marks.includes(column.key)).map(p => p.id)} />
        </>}
      </div>
    </section>
  )
}

export function Evidence({ file, inspect, links, merge, review, split, keptApart, separate }: FileView & {
  links: Link[], merge: (id: string) => void, review: () => void
  keptApart: string[], separate: (id: string) => void
}) {
  const n = file.reports.length
  const [first] = file.reports
  const near = links.filter(l => (l.marks.length || l.senderDomain) && !keptApart.includes(linkKey(file, l.file)))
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
          <p className="label">Open a suggestion to compare the reports before merging. Keep separate dismisses it for both files.</p>
          {near.map(link => <div className="row" key={link.file.id}>
            <button className="link machine" onClick={() => merge(link.file.id)}>
              {link.file.id} / {link.from.id} and {link.to.id} / {linkReason(link)}
            </button>
            <button className="link" aria-label={'Keep separate from ' + link.file.id}
              onClick={() => separate(link.file.id)}>Keep separate</button>
          </div>)}
        </div>}
      </div>
      <div className="actions">
        {links.length > 0 && <button className="btn" onClick={() => merge(links[0].file.id)}>Merge files</button>}
        <button className="btn primary" onClick={review}>Review warning</button>
      </div>
    </article>
  )
}

export function ReportSheet({ file, report, inspect, split }: FileView & { report: Report }) {
  const keys = signals(report)
  return (
    <article className="content">
      <ReportRefs ids={file.reports.map(r => r.id)} current={report.id} inspect={inspect} />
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
