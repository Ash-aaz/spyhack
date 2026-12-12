import { Box } from './common.tsx'

interface Evaluation {
  date: string
  corpusSize: number
  counts: { fakeFlagged: number; fakePassed: number; realFlagged: number; realPassed: number }
  misses: { id: string; label: string; standing: string; technique?: string }[]
}

// The evaluation script writes this file. If it is absent, the page says so instead of failing.
const found = import.meta.glob<Evaluation>('../evaluation.json', { eager: true, import: 'default' })
const evaluation: Evaluation | undefined = Object.values(found)[0]

function Measured() {
  if (!evaluation) return <p className="typed">[not yet measured]</p>
  const c = evaluation.counts
  const fakes = c.fakeFlagged + c.fakePassed
  const reals = c.realFlagged + c.realPassed
  const named = evaluation.misses.filter((m) => m.label === 'fake' && m.standing === 'Corroborated in the text')
  const realMisses = evaluation.misses.filter((m) => m.label === 'real')
  return (
    <>
      <p>
        These numbers are for the rules alone, without the model. We ran the rules on the {evaluation.corpusSize} labelled items in check/corpus/corpus.json ({fakes} fake and {reals} real) on {evaluation.date.slice(0, 10)}, and counted a report as passing if it came out as Corroborated in the text or Single named source and as flagged if it came out as
        any of the other three standings.
      </p>
      <table className="typed mt-1 border border-ink">
        <tbody>
          <tr className="border-b border-ink">
            <td className="px-2"></td>
            <td className="border-l border-ink px-2">Flagged</td>
            <td className="border-l border-ink px-2">Passed</td>
          </tr>
          <tr className="border-b border-ink">
            <td className="px-2">Fake</td>
            <td className="border-l border-ink px-2">{c.fakeFlagged}</td>
            <td className="border-l border-ink px-2">{c.fakePassed}</td>
          </tr>
          <tr>
            <td className="px-2">Real</td>
            <td className="border-l border-ink px-2">{c.realFlagged}</td>
            <td className="border-l border-ink px-2">{c.realPassed}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-1">
        {c.fakeFlagged} of {fakes} fakes were flagged and {c.realFlagged} of {reals} real reports were flagged, so {c.fakeFlagged + c.realPassed} of {evaluation.corpusSize} items were handled the way their label says.
        {named.length > 0 && ` However, all ${named.length} fakes that passed as Corroborated in the text (${named.map((m) => m.id).join(', ')}) name sources that were made up when the corpus was written, which is the case this tool can't detect.`}
        {realMisses.length > 0 && ` Alongside this, the ${realMisses.length} real reports that were flagged (${realMisses.map((m) => m.id).join(', ')}) came out as ${[...new Set(realMisses.map((m) => m.standing))].join(' or ')}, which means our rules didn't recognise how they attribute their claims.`}
        {` Finally, this is a small corpus of ${evaluation.corpusSize} items, so we'd read these numbers as an illustration of where the method works and where it doesn't rather than as a measured rate.`}
      </p>
    </>
  )
}

/** What the check reads, what it cannot, and how it can be misused. */
export function Limits() {
  return (
    <div className="mx-auto flex max-w-[80ch] flex-col gap-3 p-3">
      <Box label="What it reads">
        <p>
          ECHO Check's rules read the words of a report and work out which claims name a source and what kind of source it is, and they don't decide whether anything is true. Alongside the rules, we use Google's Gemini model through our own server in two places: it reads an image or a clip
          and gives us its text and a description, and when the analyst asks, it judges the results of a search for the named sources and the main claim. That search is run by our server in Google News headlines and Wikipedia titles, which is narrower than a full web search. A link or a PDF is read by our server directly, with no model, so its text is the page's or the file's own. The rules then read that text exactly as they read pasted text.
        </p>
      </Box>
      <Box label="The model">
        <p>
          The model can be wrong or miss things, both when it reads an image or clip and when it judges search results, so everything it produces is shown in violet, dashed and labelled as a suggestion, and none of it changes the rule-based marks or the standing. The web check can lower the handling to hold
          and can turn the decision to rebut when the claim comes back disputed, but we'd always read the linked pages before acting on it.
        </p>
        <p className="mt-1">
          When you use an image, a clip or the web check, the file or the claim and source names are sent to Google to be processed, and a link or a PDF is sent only to our own server, but text pasted into the box and read by the rules alone stays in this browser. We don't detect edited or generated images or clips, and the model is asked to describe what is visibly
          shown without naming anyone from their face. Text inside a report or an image could try to instruct the model, which is another reason its output is only ever shown as a suggestion beside the rules' reading.
        </p>
      </Box>
      <Box label="False positives">
        <p>
          Honest breaking news often rests on unnamed sources in its first hours, and whistleblowing depends on them, so a report that comes out as Anonymous only isn't necessarily wrong. In terms of what to do, we'd read that standing as a reason to look for the original or a named source before repeating the
          story, not as a sign that it's false.
        </p>
      </Box>
      <Box label="False negatives and evasion">
        <p>
          A state actor can invent a named source, forge a document reference or pass a claim through a real outlet, and our rules would read any of those as well sourced, since naming a source isn't the same as that source existing. That's why the tool lists what to verify next and doesn't verify anything
          itself.
        </p>
      </Box>
      <Box label="Bias">
        <p>
          The rules follow English-language conventions of attribution such as "said" and "according to", which means wire-style writing scores better than community, oral or non-Western reporting styles that credit sources differently. Additionally, text in other languages is read as giving no source at all,
          because none of our rules match it.
        </p>
      </Box>
      <Box label="Free-speech risk">
        <p>
          We don't think this should be used to remove or automatically label anyone's content, since it produces a reading for a person to judge rather than a filter. Every mark quotes the words it rests on and the analyst can overrule any of them, and the analyst log keeps a record of each change.
        </p>
      </Box>
      <Box label="Measured accuracy">
        <Measured />
      </Box>
    </div>
  )
}
