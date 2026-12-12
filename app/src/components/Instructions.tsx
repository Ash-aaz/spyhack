import './instructions.css'

// The guide is a disclosure, not a modal. Keep the desk usable while it is open.
function closeInstructions(event: { currentTarget: HTMLElement }) {
  const guide = event.currentTarget.closest<HTMLDetailsElement>('.desk-help')
  if (!guide?.open) return
  guide.open = false
  guide.querySelector('summary')?.focus()
}

function guideKey(event: { key: string, currentTarget: HTMLElement }) {
  if (event.key === 'Escape') closeInstructions(event)
}

export function Instructions({ onTutorial }: { onTutorial: () => void }) {
  return (
    <details className="desk-help" onKeyDown={guideKey}>
      <summary>Instructions</summary>
      <aside aria-label="Registry instructions">
        <div className="help-heading">
          <h2>Registry guide</h2>
          <button type="button" onClick={closeInstructions} aria-label="Close instructions">Close</button>
        </div>
        <ol>
          <li><strong>1. Add a case</strong>Use public or fictional data. Choose <strong>Add</strong> then <strong>New case</strong>. Leave a blank line between reports or import JSON or CSV. PDFs go to the server for text extraction. Choose <strong>Open case</strong>.</li>
          <li><strong>2. Trace the claim</strong>Choose <strong>Show the evidence</strong> under <strong>Read</strong>. Open <strong>Records</strong> and select a report to check its source.</li>
          <li><strong>3. Decide what to say</strong>Return to <strong>Summary</strong>. Choose <strong>Decide</strong>, open the brief and check the cited records before downloading it.</li>
        </ol>
        <p className="help-note">A source is where a claim’s trail of references ends in this case. Copies do not confirm it.</p>
        <button type="button" className="help-link" onClick={onTutorial}>Start tutorial</button>
      </aside>
    </details>
  )
}
