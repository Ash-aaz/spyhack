// Cover page for the one ECHO site. Each desk is a separate build served under its own path.
const built = new Set(((import.meta.env.VITE_DESKS as string | undefined) ?? 'registry,check,response').split(',').filter(Boolean))

const DESKS = [
  {
    path: 'response',
    name: 'Response',
    stage: 'Collection and processing',
    question: 'Forty staff reports of suspicious messages have come in. How many campaigns is that, and which one first?',
    does: 'Groups reports into campaigns by what they share, shows who needs a warning first and why, and lets the analyst split, merge or overrule.',
  },
  {
    path: 'registry',
    name: 'Registry',
    stage: 'Analysis, dissemination and feedback',
    question: 'Twenty-two reports say the portal is compromised. How many sources stand behind them?',
    does: 'Traces a claim to its origins, keeps copies apart from evidence, and issues a brief that cites every judgement.',
  },
  {
    path: 'check',
    name: 'Check',
    stage: 'Verification of outside reporting',
    question: 'A story is circulating. Who actually stands behind it?',
    does: 'Reads any pasted report sentence by sentence and shows which claims rest on a named source, a relayed outlet, an unnamed source or nobody.',
  },
]

const MARKS = [
  { who: 'The record', how: 'Black ink, solid lines', cls: 'typed', sample: 'Stated in the evidence.' },
  { who: 'The machine', how: 'Violet, dashed', cls: 'machine border border-dashed border-machine px-1', sample: 'Suggested by a rule, with its reason.' },
  { who: 'The analyst', how: 'Blue pencil', cls: 'pencil', sample: 'Decided by a person, and reversible.' },
]

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-desk">
      <div className="stamp bg-desk px-4 py-1 text-body text-sheet">Fictional exercise</div>
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pb-6">
        <header className="box px-6 py-5">
          <div className="flex items-baseline gap-4">
            <span className="stamp border border-ink px-2 text-count">ECHO</span>
            <span className="label">A registry for reports that repeat each other</span>
          </div>
          <h1 className="mt-4 font-form text-question font-semibold">Twenty reports repeat the same warning. How many independent sources do we actually have?</h1>
          <p className="typed mt-3 max-w-[72ch]">
            Repetition shows reach. It does not show corroboration. ECHO follows each report back to what it rests on, keeps the machine's
            suggestions apart from the record, and leaves every decision with a person who can undo it.
          </p>
        </header>

        <section className="box mt-2 px-6 pb-5 pt-3">
          <div className="label">Three desks, one case</div>
          <table className="mt-1 w-full border-collapse text-left">
            <thead>
              <tr className="label border-b border-ink">
                <th className="w-[130px] py-1 pr-4 font-normal">Desk</th>
                <th className="w-[190px] py-1 pr-4 font-normal">Stage of the intelligence process</th>
                <th className="py-1 pr-4 font-normal">The question on the desk</th>
                <th className="w-[150px] py-1 font-normal">Open</th>
              </tr>
            </thead>
            <tbody>
              {DESKS.map((d) => (
                <tr key={d.path} className="border-b border-ink align-top">
                  <td className="heading py-3 pr-4">{d.name}</td>
                  <td className="py-3 pr-4">{d.stage}</td>
                  <td className="py-3 pr-4">
                    <div className="typed">{d.question}</div>
                    <div className="label mt-1">{d.does}</div>
                  </td>
                  <td className="py-3">
                    {built.has(d.path) ? (
                      <a className="btn btn-primary" href={`./${d.path}/`}>
                        Open {d.name}
                      </a>
                    ) : (
                      <span className="typed">[not yet filed]</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-2 grid grid-cols-[1fr_1fr] gap-2">
          <div className="box px-6 pb-5 pt-3">
            <div className="label">Who made each mark</div>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              {MARKS.map((m) => (
                <div key={m.who} className="contents">
                  <dt>
                    <div className="font-medium">{m.who}</div>
                    <div className="label">{m.how}</div>
                  </dt>
                  <dd>
                    <span className={m.cls}>{m.sample}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="box px-6 pb-5 pt-3">
            <div className="label">Why it is called ECHO</div>
            <p className="typed mt-1">
              In Operation Denver a planted story was printed in one newspaper, then cited by others as if that newspaper were an
              independent source. Outlets went on citing each other until the claim looked widely confirmed. One source, many echoes.
            </p>
            <p className="label mt-2">Every record in this exercise is invented. No model runs in any desk: each machine mark is a written rule that quotes the words it matched.</p>
          </div>
        </section>
      </main>
      <div className="stamp bg-desk px-4 py-1 text-body text-sheet">Fictional exercise</div>
    </div>
  )
}
