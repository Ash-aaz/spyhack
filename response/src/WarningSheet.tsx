import { useState } from 'react'
import { levelOf, type CaseFile } from './files'
import { ReportRefs } from './ReportRefs'
import { checkWording, indicators, indicatorCopy, warningCopy, warningText } from './warning'

interface Props {
  file: CaseFile
  inspect: (id: string) => void
  edit: () => void
  approve: () => void
}

function Copy({ name, value }: { name: string, value: string }) {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <div className="copy">
      <button className={name === 'warning' ? 'btn primary' : 'link'} onClick={copy}>{state === 'copied' ? 'Copied ' : 'Copy '}{name}</button>
      {state === 'manual' && <label className="field">Select the plain text and copy it
        <textarea rows={6} value={value} readOnly onFocus={e => e.currentTarget.select()} />
      </label>}
    </div>
  )
}

export function Warning({ file, inspect, edit, approve }: Props) {
  const list = indicators(file)
  const wording = warningText(file)
  const error = checkWording(file, wording)
  const status = file.approved ? 'Approved locally / AJ / ' + file.approved : 'Draft for review'
  const source = file.modelSource ? 'Gemini draft' : file.draft ? 'Analyst wording' : 'Machine draft'
  return (
    <article className="content warning">
      <div className="row">
        <span className="stamp">Fictional exercise</span>
        <span className="typed">{file.id} / {levelOf(file)}</span>
      </div>
      <div className="row ruled">
        <h1>Staff warning</h1>
        <button className="link" onClick={edit}>Edit wording</button>
      </div>
      <p className="next-check">Check the report details with the person who filed them before sharing this warning.</p>
      <p className={file.approved ? 'pencil' : 'label'}>{status}</p>
      <div className={file.draft && !file.modelSource ? 'pencil grouping' : 'machine grouping'}>
        <span className="label">{source}{file.approved && (!file.draft || file.modelSource) ? ', approved' : ''}</span>
        <p className="original">{wording}</p>
      </div>
      {file.modelSource && <p className="typed">{file.modelSource.reportId} / “{file.modelSource.quote}”</p>}
      <ReportRefs label="Reports on file" ids={file.reports.map(r => r.id)} inspect={inspect} />
      <p className="label warning-help">Open a report number to check the wording. Approval lets you copy the warning and sends nothing.</p>
      {error && <p role="alert">{error}</p>}
      <div className="cluster warning-actions">
        {!file.approved && <button className="btn primary" disabled={!!error} onClick={approve}>Approve locally</button>}
        {file.approved && <Copy name="warning" value={warningCopy(file)} />}
        <button className="link" onClick={() => window.print()}>Print review</button>
      </div>
      <details className="indicators">
        <summary>Reported indicators</summary>
        <p className="label">For desk use only. The desk breaks up addresses with brackets and omits phone numbers, paths and query strings.</p>
        {!list.length && <p className="typed">[no recognised sender or host]</p>}
        {list.map(item => <div className="indicator" key={item.value}>
          <span className="label">{item.kind}</span>
          <span className="typed">{item.value}</span>
          <ReportRefs ids={item.refs} inspect={inspect} />
        </div>)}
        {list.length > 0 && <Copy name="indicators" value={indicatorCopy(file)} />}
      </details>
      <p className="stamp">Fictional exercise</p>
    </article>
  )
}
