import { TeamPhotos } from './TeamPhotos'
import './cover.css'

const built = new Set((import.meta.env.VITE_DESKS ?? 'registry,check,response').split(',').filter(Boolean))
const desks = [
  { id: 'response', name: 'Response', purpose: 'Decide which staff report needs attention first.' },
  { id: 'registry', name: 'Registry', purpose: 'Trace a claim to its sources and write a brief.' },
  { id: 'check', name: 'Check', purpose: 'Check a claim in a document, link, image or clip.' },
]
// One desk is entered in three challenges, so the cover says how it answers each of them.
const CHALLENGES = [
  { name: 'Intelligence Evolved', answer: 'It covers analysis, dissemination and feedback, since it traces a claim to its sources, shows which reports are copies and writes a brief that cites its evidence.' },
  { name: 'No Time to Lie', answer: 'It shows when a story that many reports repeat comes from one source, and it works on reports you paste or upload yourself.' },
  { name: 'From Manchester with Love', answer: 'It answers NCSC problem AI3 by grouping related reports about an incident and keeping every AI suggestion open to challenge by the analyst.' },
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
              : 'Work through a fictional case, then try it on your own records.'}</p>
            {demo && <a className="cover-start" href={'./' + demo + '/?demo=1'}>Start guided demo</a>}
          </div>
          {demo === 'registry' && <SourceTrace />}
        </section>
        <section className="cover-desks" aria-labelledby="desks-title">
          <h2 id="desks-title">{built.size > 1 ? 'Choose a desk' : 'Open the desk'}</h2>
          <ol>
            {desks.filter(({ id }) => built.has(id)).map(({ id, name, purpose }) => (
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
        <section className="cover-desks" aria-labelledby="challenges-title">
          <h2 id="challenges-title">How Registry answers each challenge</h2>
          <ol>
            {CHALLENGES.map(({ name, answer }) => (
              <li key={name} className="cover-row">
                <span className="cover-desk">{name}</span>
                <span className="cover-purpose">{answer}</span>
                <a className="cover-tutorial" href="./registry/" aria-label={'Open Registry for ' + name}>Open</a>
              </li>
            ))}
          </ol>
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
