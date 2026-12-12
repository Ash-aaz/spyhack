import { Box } from './common.tsx'

interface Evaluation {
  date: string
  corpusSize: number
  counts: { fakeFlagged: number; fakePassed: number; realFlagged: number; realPassed: number }
  misses: { id: string; label: string; standing: string }[]
}

// The evaluation script writes this file. If it is absent, the page says so instead of failing.
const found = import.meta.glob<Evaluation>('../evaluation.json', { eager: true, import: 'default' })
const evaluation: Evaluation | undefined = Object.values(found)[0]

function Measured() {
  if (!evaluation) return <p className="typed">[not yet measured]</p>
  const c = evaluation.counts
  const fakes = c.fakeFlagged + c.fakePassed
  const reals = c.realFlagged + c.realPassed
  const right = c.fakeFlagged + c.realPassed
  return (
    <>
      <p>
        Run on {evaluation.corpusSize} labelled items ({fakes} fake, {reals} real) on {evaluation.date.slice(0, 10)}. Corroborated in the text and Single named source count as passes; the other three standings count as flagged.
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
        {right} of {fakes + reals} handled as labelled. Fakes flagged: {c.fakeFlagged} of {fakes}. Real reports flagged: {c.realFlagged} of {reals}. A small corpus; read these as an illustration, not a rate.
      </p>
      {evaluation.misses.length > 0 && (
        <p className="mt-1">
          Misses: {evaluation.misses.map((m) => `${m.id} (${m.label}, got ${m.standing})`).join('; ')}.
        </p>
      )}
    </>
  )
}

/** What the check reads, what it cannot, and how it can be misused. */
export function Limits() {
  return (
    <div className="mx-auto flex max-w-[80ch] flex-col gap-3 p-3">
      <Box label="What it reads">
        <p>The words on the page: which claims name who stands behind them. It does not read truth, images, video or audio. For an image or clip, paste the caption and the claimed context; it checks the claim, not the pixels.</p>
      </Box>
      <Box label="False positives">
        <p>Honest breaking news often rests on unnamed sources, and whistleblowing depends on them. An anonymous standing means "find the original", not "false".</p>
      </Box>
      <Box label="False negatives and evasion">
        <p>A state actor can invent a named source, forge a document reference, or launder a claim through a real outlet. Naming a source is not the same as the source existing. The tool flags what to verify; it does not verify.</p>
      </Box>
      <Box label="Bias">
        <p>The rules follow English-language conventions of attribution ("said", "according to"). Wire-style writing scores better than community, oral or non-Western reporting styles. Text in other languages is read as unsourced.</p>
      </Box>
      <Box label="Free-speech risk">
        <p>It must not be used to suppress or auto-label content. It produces a reading for a person to judge, not a filter. Every mark quotes its words and the analyst can overrule any of them.</p>
      </Box>
      <Box label="Measured accuracy">
        <Measured />
      </Box>
    </div>
  )
}
