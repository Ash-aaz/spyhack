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
            <p>{demo === 'registry'
              ? 'Find out where a rumour about the staff portal started and decide what to tell your colleagues.'
              : 'Work through a fictional case, then try one of the desks on your own.'}</p>
            {demo && <a className="cover-start" href={'./' + demo + '/?demo=1'}>Start guided demo</a>}
          </div>
          {demo === 'registry' && <SourceTrace />}
        </section>
        <section className="cover-desks" aria-labelledby="desks-title">
          <h2 id="desks-title">Choose a desk</h2>
          <ol>
            {desks.map(({ id, name, purpose }) => (
              <li key={id} className="cover-row">
                {built.has(id)
                  ? <a className="cover-desk" href={'./' + id + '/'} aria-label={'Open ' + name}>{name}</a>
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
            <p>Guided demos use fictional data and leave your work untouched. Each desk keeps separate cases in this browser. Choose <strong>New case</strong> to try public or fictional records and <strong>Open cases</strong> to switch back.</p>
            <p>Registry and Response can send records to Google’s Gemini for a second opinion. Check the quoted words before accepting anything. A match can’t prove a story is true.</p>
            <p>Check can ask Gemini to read media. The web check looks for named sources in public headlines and Wikipedia. Check the source before repeating a claim.</p>
          </details>
          <TeamPhotos variant="stamp" />
        </footer>
      </main>
    </div>
  )
}
