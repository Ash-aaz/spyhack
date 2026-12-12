# Intelligence Evolved: ECHO Registry

Desk: https://spyhack-eight.vercel.app/registry/ (full workspace at `/registry/?view=desk`). Dry run: [`larp.md`](../../larp.md), Registry section. Registry is now the only desk on the site and is also entered in No Time to Lie and From Manchester with Love, each with its own pitch.

## Submission text

ECHO Registry works at the analysis stage of the intelligence process, for a duty analyst who has to brief an incident lead on a claim that many reports repeat. The problem it fixes is that 22 reports get counted as 22 confirmations when most of them are copies of one original, which makes the analyst more certain than the evidence allows. Registry works out which report copied which, using links written in the text such as addresses, repost markers and named outlets, and it shows the exact words behind every link. It counts sources rather than reports, and in the built-in fictional case 22 reports turn out to be 1 source. Nothing is deleted, every action goes in a log and can be undone, and the result is a short written brief that cites its evidence for the incident lead. It works on any case loaded from pasted text, JSON, CSV or PDF. Nobody outside the team has been timed using it yet.

## How it meets each judging criterion

| Criterion (guide order) | What we show on screen | Honest status |
| --- | --- | --- |
| Working demo | The summary reads "22 reports, 1 source", **Show the evidence** opens the full desk, and **New case** loads `test/registry/marlow-footbridge.json` to show 8 reports and 1 source on a second invented case. | Shown working |
| Fit to the intelligence process | The analysis stage, for a duty analyst briefing an incident lead. **Decide** then **Open the brief** shows the written advice with its evidence, which is what the next stage (dissemination) receives. | Shown working |
| Analytical value | **Add 10 copies** takes reports to 32 while sources stay at 1 and the advice doesn't change, and **Add record** with one official statement does change it. This shows the tool resists counting volume as confirmation. Whether it makes a person faster or better is not measured, since nobody outside the team has been timed. | Partly. The bias point is shown, but "measurably faster or better" is not measured unless [the timing test](human-timing-test.md) is run |
| Data handling and sourcing | Every link shows the words it is based on, a record can be left out of the assessment and put back, and every action is in the log and can be undone. It keeps source reliability, amount of evidence, analyst confidence and urgency apart. An A to F source grade on each record and a brief download with its evidence list and log were merged in PR #48 shortly before the deadline, so check them on the live site before showing them. | Shown working for sources and audit trail. Grading and download partly, not rehearsed |
| Innovation | The article sits on a visible stack of 20 copies, and the judge can try to change the advice by adding copies. | Shown working |
| Presentation | The 2:15 script below, with one number and one limit. | Rehearse |

## Spoken pitch (2 minutes 15 seconds)

Start with Registry open on the summary at `/registry/`, the **Read** step showing "22 reports, 1 source". Press **Reset case** in the full desk beforehand if it was used in a rehearsal.

| Time | Who | On screen | What they say |
| --- | --- | --- | --- |
| 0:00 | A | Summary on **Read**, pointing at "22 reports, 1 source". | "Registry answers Intelligence Evolved at the analysis stage, for a duty analyst who has to brief an incident lead on a claim that lots of reports repeat. The screen says 22 reports and 1 source, and that's the one number we want you to remember, since in this invented case almost all of those reports are copies of a single article." |
| 0:20 | A | Still on **Read**. | "An analyst who counts 22 reports as 22 confirmations ends up more certain than the evidence allows, which is how a planted story got believed in Operation Denver, where our name comes from." |
| 0:35 | B | Press **Show the evidence**. The full desk opens with the article on its stack of 20 copies. | "The article sits on a stack of 20 copies, and every link comes from something written in the record, like an address or a named outlet. Each link shows the exact words it's based on, so the analyst can check it rather than trust it." |
| 0:55 | B | Press **Add 10 copies**. | "We're adding ten more copies now. Reports go to 32, but sources stay at 1 and the advice doesn't change, because more copies of the same article aren't more evidence." |
| 1:10 | B | Press **Add record**. | "This is one official statement from the organisation itself, and the advice changes straight away, since it's a new first-hand source and not another repeat. Nothing gets deleted, and every action is in the log and can be undone." |
| 1:25 | C | Press **Summary**, then **Decide**, then **Open the brief**. | "The output feeds the next stage. This is the brief the incident lead receives, written in plain words, with each statement citing the records it rests on." |
| 1:40 | C | Go to **Add**, press **New case**, upload `test/registry/marlow-footbridge.json` and open it. | "It isn't tied to our example. This is a different invented case loaded from a file, and it shows 8 reports and 1 source for the first claim. It also takes pasted text, CSV and PDF." |
| 1:55 | C | Leave the new case on screen. | "Written rules do the linking, and a Gemini model only suggests claims and links when asked, which count for nothing until the analyst accepts them. In terms of limits, nobody outside the team has been timed using Registry yet, so we aren't claiming it makes an analyst faster." |
| 2:15 | | Stop and take questions. | |

If the timing test has been run, C replaces the last sentence with the sentence from [human-timing-test.md](human-timing-test.md). That adds a second measured result, so A then drops "and that's the one number we want you to remember".

## 30-second version

Open on the summary. A: "Registry is for the analysis stage of the intelligence process, and it shows that these 22 reports come from 1 source." B presses **Show the evidence**, then **Add 10 copies**: "Ten more copies take reports to 32, but sources stay at 1 and the advice stays the same." B presses **Add record**: "One official statement changes the advice, since it's a real new source." C: "Nobody outside the team has been timed using it yet, so we aren't claiming it's faster."

## Likely questions and plain answers

| Question | Answer |
| --- | --- |
| Why should we trust it? | Every link shows the words in the record it came from, so you don't have to trust it, you can check it. On the built-in case our replay found all 22 references between records that our answer key lists, with none missing and none extra, although that's one constructed case and not a general accuracy figure. |
| What about the model? | Gemini only runs when the analyst asks for suggestions. Each suggestion has to quote words that are really in the record, it's marked as the model's, and it counts for nothing until the analyst accepts it. If the call fails, which can happen since the key is on a free plan, the desk says so and uses its rules. |
| What did you not get done? | We haven't timed anyone outside the team, so "measurably faster" is not measured. The source grading and brief download went in just before the deadline and haven't been rehearsed in a pitch, and the rules only find links that are written in the text. |
| Has anyone timed an analyst using it? | No. Nobody outside the team has used it with a timer, which is the measurement this challenge asks for and the one we don't have. We have a ten-minute protocol for it in the repo, and we'd rather say it's missing than guess a number. |
| What if the copies don't contain an address or a name? | Then Registry can only compare wording, which it shows as a possible link and doesn't count as proof. The pasted Brindle Market test shows this, with 4 records, 2 origins and 2 unresolved links, which is the honest result for bare text. |
| Is any of this real data? | No. Every record in the built-in case and the test files is invented, and the new-case screen asks for synthetic or public data only. |
| Did you write the code? | AI coding agents wrote it, directed by us, and reviewed each other's work. We decided what it does and why, and we can explain each design decision, for example why links have to come from written words. |
| Which stage does the output go to? | Dissemination. The brief, with its evidence listed, is handed to the incident lead, and if new evidence arrives the analyst revises it, which is the feedback stage. |

## If something breaks on stage

If the summary or a button misbehaves, open `/registry/?view=desk` to go straight to the full workspace, and press **Reset case** to get back to 22 reports and 1 source.
If an upload fails, carry on with the built-in case and say the second case loads from `test/registry/marlow-footbridge.json` with 8 reports and 1 source.
