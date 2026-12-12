import { useState } from 'react'
import type { CaseFile } from './files'

interface Steps {
  file: CaseFile
  reportId: string
  read: () => void
  compare: () => void
  review: () => void
}

export function SideGuide({ file, reportId, read, compare, review }: Steps) {
  const [open, setOpen] = useState(true)
  return (
    <section className="paper side-guide" aria-labelledby="guide-heading">
      <div className="row">
        <h2 id="guide-heading">How to use Response</h2>
        <button className="link" aria-controls="guide-steps" aria-expanded={open}
          aria-label={open ? 'Hide instructions' : 'Show instructions'} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      <ol id="guide-steps" hidden={!open}>
        <li><button className="link" onClick={read}>Read {reportId}</button> to see how the person responded.</li>
        <li>{file.reports.length > 1
          ? <><button className="link" onClick={compare}>Compare evidence</button> and split any report about a different event.</>
          : <><button className="link" onClick={compare}>Check evidence</button> for links to other files before merging.</>}</li>
        <li><button className="link" onClick={review}>Review the warning</button>{file.approved
          ? ' or copy the text you approved.'
          : ' and check its sources before approval.'}</li>
      </ol>
    </section>
  )
}

export function Guide() {
  return (
    <div className="guide">
      <h3>Choose a file from the queue</h3>
      <p>Response groups 40 fictional reports from Northbridge staff into files. Each file may describe one incident. Start with <strong>Review first</strong> and compare it with <strong>Most reported</strong>. Sorting by <strong>Volume</strong> changes the order but leaves the urgency of each file alone.</p>
      <p>To try your own example, choose <strong>Add report</strong>, enter fictional report text and select the action the person took. Check where the report will go before you choose <strong>File report</strong>.</p>
      <h3>Check the urgency</h3>
      <p>Open the report number under the urgency suggestion to see what the person reported. A payment or a disclosure of sensitive details suggests Immediate. Opening a link or file, or mentioning certain sensitive terms, suggests Priority. Other reports start at Routine and may still need attention.</p>
      <p>Use <strong>Change urgency</strong> to record a different judgement and give your reason.</p>
      <h3>Check which reports belong together</h3>
      <p>A shared mailbox domain or a single match can suggest a possible link. Open it to compare the reports before merging, or choose <strong>Keep separate</strong> to dismiss it. The analyst log records that choice and lets you undo it.</p>
      <p>Under <strong>Evidence</strong>, compare the sender, destination host and wording. The rules use the first 40 eligible terms in the subject or, if it is blank, the report text. A new report must match at least two fields with every report in exactly one file. Files with analyst decisions stay separate.</p>
      <p>Unrelated reports can share a service. Use <strong>Split</strong> to move one to a new file. If two files describe the same event, use <strong>Merge files</strong>. Both changes require a reason and clear previous drafts and urgency decisions for the affected files.</p>
      <h3>Review a staff warning</h3>
      <p>Open <strong>Staff warning</strong> and follow the report numbers to check the draft. Use <strong>Edit wording</strong> to correct it. <strong>Approve locally</strong> lets you copy the warning. Editing it again withdraws approval. Response never sends the warning or blocks an address.</p>
      <h3>Read the marks</h3>
      <p className="typed">Black type shows the original report.</p>
      <p className="machine grouping">Violet dashes mark rule suggestions and template drafts. The desk uses no language model.</p>
      <p className="pencil">Blue pencil shows your decisions under the exercise initials AJ.</p>
      <h3>Undo a change or start again</h3>
      <p>Use <strong>Undo last</strong> to reverse up to 50 changes. Reloading clears the exercise. Choose <strong>Open cases</strong> to switch between named cases saved in this browser or delete one. Export and duplicate copy reports only. Keep copies and printouts private.</p>
    </div>
  )
}
