# No Time to Lie: ECHO Registry

Desk: https://spyhack-liart.vercel.app/registry/ (full workspace at `/registry/?view=desk`). Dry run: [`larp.md`](../../larp.md), Registry section. This is the same desk we enter in Intelligence Evolved and From Manchester with Love, presented here for No Time to Lie.

## Submission text

ECHO Registry helps decide whether a widely repeated story is as well supported as it looks, and its answer is that a claim repeated by many reports is often one source. You give it the reports about a story, pasted or as a JSON, CSV or PDF file, and it shows where the story started and which reports are copies, using links written in the text such as an address, a repost marker, a named outlet or a shared sender, and every link shows the words it rests on. Similar wording alone is shown as a possible link and never merged. In the built-in invented case 22 reports turn out to be 1 source, and ten more copies leave it at 1. A Gemini model only suggests links when asked, and they count for nothing until a person accepts them. Registry doesn't read images or clips, doesn't rate a single article's truth, and has no accuracy figure on real and fake examples.

## How it meets each judging criterion

| Criterion (guide order) | What we show on screen | Honest status |
| --- | --- | --- |
| Detection approach | The method traces copying rather than judging wording, so it counts sources instead of reports. On the built-in case the engine found 22 of 22 expected reference links against an answer key the app never reads, and 153 automated tests pass. | Partly. The method is shown working, but it has not been tested on real and fake news examples and there is no accuracy figure for telling real from fake |
| Explainability | Each link shows the exact words it rests on, the findings give counts (mentions, traced origins, unresolved links), and **Decide** then **Open the brief** shows a brief that cites the records and states its uncertainty. A possible link from similar wording is shown dashed and never merged, so the user can judge it. | Shown working |
| Working demo | **New case** takes the judge's article pasted in, several reports about the same story, or a PDF. With one article and no written references it shows one report and nothing to trace, so we then open `test/registry/marlow-footbridge.json`, which shows 8 reports and 1 source for the first claim. | Shown working for text, JSON, CSV and PDF. Images and clips are not read at all |
| Limits and misuse | False positives are limited because only written links count and similar wording is never merged, but a shared sender or a wrong outlet name could still link two reports wrongly. A state actor evades it by writing copies with no address, repost marker or outlet name and with varied wording, which then look like separate sources, or by inventing several sources that don't cite each other. It doesn't label or remove anything, which limits the free-speech risk, but it can make a genuine story that many outlets copied look thin. | Explained in the pitch and answers. Not measured, and there is no limits page on the desk |
| Real-world fit | Built around an analyst or press officer who has to decide whether a repeated claim is confirmed, ending in a cited brief for the person who decides. | Partly. Nobody outside the team has used it |
| Presentation | The 2:15 script below, with one number and one limit. | Rehearse |

## Spoken pitch (2 minutes 15 seconds)

Start with Registry open on the summary at `/registry/`, the **Read** step showing "22 reports, 1 source". Have `test/registry/marlow-footbridge.json` in a folder on the desktop. Press **Reset case** in the full desk beforehand if it was used in a rehearsal.

| Time | Who | On screen | What they say |
| --- | --- | --- | --- |
| 0:00 | A | Summary on **Read**, pointing at "22 reports, 1 source". | "Registry answers No Time to Lie by showing that a claim repeated by lots of reports is often only one source, and it shows where a story started and which reports are copies rather than just calling it fake. In this invented case there are 22 reports and they come from 1 source." |
| 0:20 | B | Press **Show the evidence**, then **Show 20 copies**. | "The first article sits on a stack of copies. Every link comes from something written in the report, like an address, a repost marker or the name of the outlet that published the original, and each link shows the exact words it rests on, so you can check it yourself." |
| 0:45 | B | Press **Add 10 copies**. | "Ten more copies take it to 32 reports, but it's still 1 source and the brief doesn't change, since more copies of the same article aren't more evidence." |
| 1:00 | C | Go to **Add**, press **New case**, paste the judge's article or upload their PDF, name the case, and open it. | "We'd like to run your own example now. If you give us one article on its own, Registry will show one report and nothing to trace, because it works on several reports about the same story and looks for where they copied each other. If you have a few reports about the same story, we'll paste them all in." |
| 1:25 | C | Press **New case** again, upload `test/registry/marlow-footbridge.json`, and open it. | "This is a prepared invented case with 12 records, and for the first claim it finds 8 reports and 1 source, with the copies stacked on the original." |
| 1:40 | C | Point to a link and its quoted words. | "A Gemini model is only used when you press **Ask Gemini**, and its suggestions quote the records and count for nothing until the analyst accepts them. On our built-in case the engine found 22 of 22 expected links against an answer key the app never reads." |
| 1:55 | C | Stay on the case. | "However, that's one constructed case, and we have no accuracy figure on real and fake news examples. Registry doesn't read images or clips, and it doesn't rate whether a single article is true." |
| 2:15 | | Stop and take questions. | |

## 30-second version

Open on the summary. A: "Registry shows that a claim repeated by many reports is often one source, and here 22 reports come from 1 source." B presses **Show the evidence**, then **Add 10 copies**: "Ten more copies make 32 reports and still 1 source, and every link shows the words it rests on." C: "We have no accuracy figure on real and fake examples, and it doesn't read images or clips or rate a single article."

## Likely questions and plain answers

| Question | Answer |
| --- | --- |
| Can it tell me if this article is fake? | No. It doesn't rate a single article's truth. It tells you how many separate sources are behind a set of reports and which ones are copies, which is one part of deciding whether something is real. |
| What about an image or a clip? | It doesn't read images or clips. It works on text, pasted or from JSON, CSV or PDF files. |
| How accurate is it? | On the built-in invented case it found 22 of 22 expected reference links against an answer key the app never reads. That's one case we built, and we haven't measured accuracy on real and fake news examples, so we don't have the figure this challenge asks for. |
| How would a state actor get round it? | By writing copies that don't give an address, don't say they're reposts and don't name the outlet, and by varying the wording, so each one looks like a separate source. Registry would then show them as separate or as possible links. It only finds links that are written in the text. |
| What about false positives and bias? | Similar wording alone is never merged, only shown as a possible link, which keeps false links down. A shared sender or a named outlet could still link two reports that are really independent, and the analyst can see the words behind each link and undo anything. |
| What about free speech? | It doesn't label or remove anything, it only shows where reports came from, and a person makes the decision. The risk is that a true story that many outlets copied looks like one source, which is accurate about the sourcing but not about the truth. |
| What about the model? | Written rules find the links. Gemini runs only when someone presses **Ask Gemini** or **Ask the analyst**, its suggestions quote the records, and they count for nothing until the analyst accepts them. The key is on a free tier, so a call can fail, and the rules still run. |
| What did you not get done? | No accuracy figure on real and fake examples, no image or clip reading, and nobody outside the team has used it. |

## If something breaks on stage

If the judge's article won't load or paste, say so plainly and open `test/registry/marlow-footbridge.json` from the desktop, which shows 8 reports and 1 source for the first claim.
If the summary or a button misbehaves, open `/registry/?view=desk` and press **Reset case** to get back to 22 reports and 1 source.
If **Ask Gemini** fails, say the free-tier call failed and the rules are still running, then carry on.
