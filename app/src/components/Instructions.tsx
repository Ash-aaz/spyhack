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
          <li><strong>1. Add a case</strong>Choose <strong>New case</strong> under <strong>Add</strong>. Paste one report per paragraph or import JSON, CSV or a text-based PDF.</li>
          <li><strong>2. Trace the claim</strong>Choose <strong>Show the evidence</strong>. Open a stack to see copies. Choose <strong>Records</strong> to inspect and grade each report.</li>
          <li><strong>3. Decide what to say</strong>Return to <strong>Summary</strong>. Choose <strong>Decide</strong>, open the brief and check the cited records before downloading it.</li>
        </ol>
        <p className="help-note">A traced source is the earliest record found in this case. Copies can spread a claim without confirming it.</p>
        <button type="button" className="help-link" onClick={onTutorial}>Start tutorial</button>
      </aside>
    </details>
  )
}
