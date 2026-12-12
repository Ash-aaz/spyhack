import { TeamPhotos } from './TeamPhotos'
import './cover.css'

const built = new Set((import.meta.env.VITE_DESKS ?? 'registry,check,response').split(',').filter(Boolean))
const desks = [
  { id: 'response', name: 'Response', purpose: 'Decide which staff report needs attention first.' },
  { id: 'registry', name: 'Registry', purpose: 'Trace a claim to its sources and write a brief.' },
  { id: 'check', name: 'Check', purpose: 'Check a claim in a document, link, image or clip.' },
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
        </div>
      </header>
      <main className="cover-page">
        <section className="cover-intro">
          <div>
            <h1>Trace a report<br />to its source.</h1>
            <p>Registry shows which reports are copies of one another and where a story started, so you can tell a real confirmation from a repeat.</p>
            <p className="cover-hints">It is built for an analyst writing a brief, for checking a story that only looks confirmed, and for deciding what to tell staff during an incident.</p>
            <div className="cover-actions">
              <a className="cover-start" href="./registry/">Open Registry</a>
              {demo && <a className="cover-second" href={'./' + demo + '/?demo=1'}>Start guided demo</a>}
            </div>
          </div>
          {demo === 'registry' && <SourceTrace />}
        </section>
        <footer className="cover-footer">
          <details>
            <summary>How to read the case files</summary>
            <p><strong>Black ink</strong> shows what the original records say. <span className="cover-machine">Violet</span> marks a suggestion. <em>Blue pencil</em> records an analyst’s decision.</p>
            <p>The guided demo uses fictional data and leaves your work untouched. Cases are kept in this browser. Choose <strong>New case</strong> to try public or fictional records and <strong>Open cases</strong> to switch between them.</p>
            <p>Registry can send records to Google’s Gemini for a second opinion when you ask it to. Check the quoted words before accepting anything. A match can’t prove a story is true.</p>
          </details>
          <TeamPhotos variant="stamp" />
        </footer>
      </main>
    </div>
  )
}
