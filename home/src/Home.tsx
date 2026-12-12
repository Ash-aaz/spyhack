import { closeInstructions, guideKey } from '../../tutorial/instructions'
import { TeamPhotos } from './TeamPhotos'
import './cover.css'

const built = new Set((import.meta.env.VITE_DESKS ?? 'registry,check,response').split(',').filter(Boolean))
const desks = [
  { id: 'response', name: 'Response', purpose: 'Prioritise suspicious messages and draft a staff warning.' },
  { id: 'registry', name: 'Registry', purpose: 'Trace repeated claims to their sources and write a brief.' },
  { id: 'check', name: 'Check', purpose: 'See who a story quotes and decide whether to share it.' },
]
const demo = built.has('registry') ? 'registry' : desks.find(d => built.has(d.id))?.id

function SourceTrace() {
  return (
    <figure className="cover-trace" aria-label="Twenty copies of Wire North report E-001 trace back to a single source.">
      <svg viewBox="0 0 320 164" aria-hidden="true" fill="none" stroke="currentColor">
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M 3 ${6 + i * 8} h 27 C 150 ${6 + i * 8} 159 82 281 82`} />
        ))}
        <path d="M 281 82 h 27" strokeWidth="2" />
        <circle cx="310" cy="82" r="6" fill="currentColor" />
      </svg>
      <figcaption aria-hidden="true"><span>20 copies</span><span>1 source</span></figcaption>
    </figure>
  )
}

export default function Home() {
  return (
    <div className="cover">
      <header className="cover-header">
        <div className="cover-exercise">Fictional exercise</div>
        <div className="cover-mast">
          <TeamPhotos variant="wordmark" />
          <span>Northbridge</span>
          <details className="desk-help" onKeyDown={guideKey}>
            <summary>How to use ECHO</summary>
            <aside aria-label="ECHO instructions">
              <div className="help-heading">
                <h2>ECHO guide</h2>
                <button type="button" onClick={closeInstructions} aria-label="Close instructions">Close</button>
              </div>
              <ol>
                <li><strong>1. Choose a task</strong>Use <strong>Response</strong> for suspicious messages, <strong>Registry</strong> for repeated claims or <strong>Check</strong> for a story you might share.</li>
                <li><strong>2. Try a case</strong>Select a desk’s <strong>Tutorial</strong> for a guided example. To use your own fictional records, open the desk and select <strong>Add</strong>.</li>
                <li><strong>3. Review the result</strong>Use <strong>Read</strong> to inspect the sources. Choose <strong>Decide</strong> to review the warning, brief or source sheet before sharing it.</li>
              </ol>
              <p className="help-note">Each desk stores its own cases in this browser. Switching desks leaves your case where you started it. Use public or fictional material.</p>
              {demo && <a className="help-link" href={'./' + demo + '/?demo=1'}>Try the guided example</a>}
            </aside>
          </details>
        </div>
      </header>
      <main className="cover-page">
        <section className="cover-intro">
          <div>
            <h1>Which reports<br /> should you act on?</h1>
            <p>ECHO helps analysts decide what needs attention, what the evidence supports and what to tell staff.</p>
            {demo && <div className="cover-call">
              <a className="cover-start" href={'./' + demo + '/?demo=1'}>Start guided demo</a>
              <span>{demo === 'registry' ? 'Trace a rumour in Registry.' : 'Try a fictional case.'}<br />No files needed.</span>
            </div>}
          </div>
          {demo === 'registry' && <SourceTrace />}
        </section>
        <section className="cover-desks" aria-labelledby="desks-title">
          <h2 id="desks-title">Choose a desk</h2>
          <ol>
            {desks.map(({ id, name, purpose }) => (
              <li key={id} className="cover-row">
                {built.has(id)
                  ? <a className="cover-desk" href={'./' + id + '/'} aria-label={'Open ' + name}>{name}<span className="desk-arrow" aria-hidden="true">→</span></a>
                  : <span className="cover-desk">{name}</span>}
                <span className="cover-purpose">{purpose}</span>
                {built.has(id)
                  ? <a className="cover-tutorial" href={'./' + id + '/?demo=1'} aria-label={name + ' tutorial'}>Tutorial</a>
                  : <span className="cover-unavailable">Unavailable</span>}
              </li>
            ))}
          </ol>
        </section>
        <footer className="cover-footer">
          <details>
            <summary>How to read the case files</summary>
            <p><strong>Black ink</strong> shows what the original records say. <span className="cover-machine">Violet</span> marks a suggestion. <em>Blue pencil</em> records an analyst’s decision.</p>
            <p>Guided demos use fictional data and leave your work untouched. Each desk keeps separate cases in this browser. Select <strong>Add</strong> for your own fictional records. Cases stay separate across desks.</p>
            <p>Registry and Response can send records to Google’s Gemini for a second opinion. Check the quoted words before accepting anything. A match can’t prove a story is true.</p>
            <p>PDFs go to the server for text extraction. Check can ask Gemini to read images and clips. The web check looks for named sources in public headlines and Wikipedia. Check the source before repeating a claim.</p>
          </details>
          <TeamPhotos variant="stamp" />
        </footer>
      </main>
    </div>
  )
}
