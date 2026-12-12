import { TeamPhotos } from './TeamPhotos'
import './cover.css'

const built = new Set((import.meta.env.VITE_DESKS ?? 'registry,check,response').split(',').filter(Boolean))
const desks = [
  { id: 'response', name: 'Response', purpose: 'Choose which staff reports to investigate first.' },
  { id: 'registry', name: 'Registry', purpose: 'Trace a claim to its sources and write a brief.' },
  { id: 'check', name: 'Check', purpose: 'Check the sources behind text, links, images or clips.' },
]
const demo = built.has('registry') ? 'registry' : desks.find(d => built.has(d.id))?.id

function CaseFile() {
  return (
    <figure className="case-art" aria-label="Twenty copies of the Wire North article E-001 count as one source.">
      <div className="case-slip" aria-hidden="true">
        <div className="case-ref"><b>E-001</b><span>12 DEC 26</span></div>
        <div className="case-wire">WIRE NORTH</div>
        <div className="case-rule" />
        <div className="case-rule" />
        <div className="case-rule short" />
        <div className="case-copy">20 copies</div>
      </div>
      <figcaption>One traced origin</figcaption>
    </figure>
  )
}

export default function Home() {
  return (
    <div className="cover">
      <header className="cover-header">
        <TeamPhotos variant="wordmark" />
        <span className="cover-office">Northbridge</span>
        <span className="cover-exercise">Fictional exercise</span>
      </header>
      <main className="cover-folder">
        <section className="cover-intro">
          <div>
            <h1>Trace a report<br />to its source.</h1>
            <p>{demo === 'registry'
              ? 'Follow a claim about a staff portal breach and see which evidence changes the advice to staff.'
              : 'Work through a fictional case, then try one of the desks on your own.'}</p>
            {demo && <a className="cover-start" href={'./' + demo + '/?demo=1'}>Start guided demo</a>}
          </div>
          <CaseFile />
        </section>
        <section className="cover-desks" aria-labelledby="desks-title">
          <h2 id="desks-title">Choose a desk</h2>
          <ol>
            {desks.map(({ id, name, purpose }, index) => (
              <li key={id} className="cover-row">
                <span aria-hidden="true" className="cover-num">0{index + 1}</span>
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
            <p>In Registry, you can send records to Google’s Gemini for suggested claims and links. Check the quoted words before accepting anything. A match can’t prove a story is true.</p>
            <p>Check can use Gemini to read media and look for a named source in public headlines and Wikipedia. Review what it finds before repeating a claim.</p>
          </details>
          <TeamPhotos variant="stamp" />
        </footer>
      </main>
    </div>
  )
}
