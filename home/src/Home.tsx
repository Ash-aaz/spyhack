// Cover page for the one ECHO site. Each desk is a separate build served under its own path.
const built = new Set(((import.meta.env.VITE_DESKS as string | undefined) ?? 'registry,check,response').split(',').filter(Boolean))

const DESKS = [
  {
    path: 'response',
    name: 'Response',
    stage: 'Collection and processing',
    does: 'Response takes 40 fictional staff reports of suspicious messages and groups the ones which share a sender, a host or wording. It then suggests which group should be reviewed first and gives the reason for it, and the analyst can split or merge the groups and change the urgency.',
  },
  {
    path: 'registry',
    name: 'Registry',
    stage: 'Analysis, dissemination and feedback',
    does: 'Registry takes 24 fictional records about a claim that a staff portal was compromised and traces each record back to the record it refers to. It counts the mentions, the traced origins and the unresolved links separately, and it writes a brief in which every judgement cites the records it is based on.',
  },
  {
    path: 'check',
    name: 'Check',
    stage: 'Verification of outside reporting',
    does: "Check reads a report from pasted text, a link, an image or a short clip, and marks each sentence by the kind of source it gives, which can be a named source, another outlet, an unnamed source or no source. It can also look up the named sources in news headlines and Wikipedia. It doesn't decide whether the report is true.",
  },
]

const MARKS = [
  { who: 'The record', how: 'Black text and solid lines', cls: 'typed', sample: 'This comes from the records themselves.' },
  { who: 'Our rules', how: 'Violet and dashed', cls: 'machine border border-dashed border-machine px-1', sample: 'This is a suggestion made by one of our rules, and it shows the words it matched.' },
  { who: 'The analyst', how: 'Blue and italic', cls: 'pencil', sample: 'This is a decision made by the analyst, and it can be undone.' },
]

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-desk">
      <div className="stamp bg-desk px-4 py-1 text-body text-sheet">Fictional exercise</div>
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pb-6">
        <header className="box px-6 py-5">
          <div className="flex items-baseline gap-4">
            <span className="stamp border border-ink px-2 text-count">ECHO</span>
            <span className="label">A tool for tracing reports back to their sources</span>
          </div>
          <h1 className="mt-4 font-form text-question font-semibold">ECHO helps an analyst find out how many independent sources are behind a set of reports.</h1>
          <p className="typed mt-3 max-w-[72ch]">
            When several reports repeat the same claim it is easy to count them as separate confirmations, but often most of them are copies
            of one original report. We built ECHO to trace each report back to the report it relies on, and to show which links are stated
            in the reports themselves and which are only suggested by our rules. Every decision is left to the analyst, who can undo it.
          </p>
        </header>

        <section className="box mt-2 px-6 pb-5 pt-3">
          <div className="label">The three desks</div>
          <table className="mt-1 w-full border-collapse text-left">
            <thead>
              <tr className="label border-b border-ink">
                <th className="w-[130px] py-1 pr-4 font-normal">Desk</th>
                <th className="w-[190px] py-1 pr-4 font-normal">Stage of the intelligence process</th>
                <th className="py-1 pr-4 font-normal">What the desk does</th>
                <th className="w-[150px] py-1 font-normal">Open</th>
              </tr>
            </thead>
            <tbody>
              {DESKS.map((d) => (
                <tr key={d.path} className="border-b border-ink align-top">
                  <td className="heading py-3 pr-4">{d.name}</td>
                  <td className="py-3 pr-4">{d.stage}</td>
                  <td className="py-3 pr-4">
                    <div className="typed">{d.does}</div>
                  </td>
                  <td className="py-3">
                    {built.has(d.path) ? (
                      <a className="btn btn-primary" href={`./${d.path}/`}>
                        Open {d.name}
                      </a>
                    ) : (
                      <span className="typed">[not on the site yet]</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-2 grid grid-cols-[1fr_1fr] gap-2">
          <div className="box px-6 pb-5 pt-3">
            <div className="label">How to read the marks</div>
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
              The name comes from circular reporting, where outlets cite each other until a claim looks like it has been confirmed many
              times. A Cold War example is Operation Denver, in which a planted story was printed in one newspaper and was later cited by
              other outlets as if that newspaper were an independent source.
            </p>
            <p className="label mt-2">
              All of the records in the built-in examples are invented. Most suggestions come from written rules which show the words they
              matched. Alongside this, Check can ask a Google Gemini model to read an image or a clip and to judge whether a named source
              appears in news headlines and Wikipedia, and its answers are marked as the model's and are left for the analyst to accept.
            </p>
          </div>
        </section>
      </main>
      <div className="stamp bg-desk px-4 py-1 text-body text-sheet">Fictional exercise</div>
    </div>
  )
}
