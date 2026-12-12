# From Manchester with Love: ECHO Registry

Desk: https://spyhack-eight.vercel.app/registry/ (full workspace at `/registry/?view=desk`). NCSC problem AI3, "How can AI strengthen threat detection, triage and incident response?" Dry run: [`larp.md`](../../larp.md), Registry section. This is the same desk we enter in Intelligence Evolved and No Time to Lie, presented here for the NCSC problem.

## Submission text

ECHO Registry answers part of NCSC problem AI3 for an analyst handling a possible incident, where many reports describe the same event and defenders must be able to understand, challenge and act on what AI suggests. It groups related reports back to their origin, which combines incomplete evidence from several sources into a pattern no single report shows, and it counts sources rather than reports, so 22 reports in the built-in invented case are 1 source. Written rules find the links and each link shows the words it rests on. A Gemini model only suggests links when a button is pressed, its quotes are checked against the records, and nothing counts until the analyst accepts it. The output is a cited brief that states its uncertainty and leaves the decision to a person. Record text is treated as text and nothing is sent or blocked. It is not alert triage, and cost and scale haven't been measured.

## How it meets each judging criterion

| Criterion (guide order) | What we show on screen | Honest status |
| --- | --- | --- |
| Technical execution | The summary reads "22 reports, 1 source", **Show the evidence** opens the full desk, **Add 10 copies** gives 32 reports and still 1 source with the brief unchanged, and **New case** loads `test/registry/marlow-footbridge.json` (8 reports, 1 source for the first claim). 153 automated tests pass. | Shown working. Odd or broken files have not been checked on the live site |
| Problem understanding | One focused strand of AI3, which is grouping related reports about a possible incident and combining incomplete multi-source evidence, with incident-response support through a brief that summarises the evidence without hiding uncertainty. It is for the analyst who has to brief an incident lead. It does not cover alert triage or supply-chain monitoring. | Shown working for that strand |
| Security and robustness | Record text is treated as text. The model only sees records when someone presses **Ask Gemini** or **Ask the analyst**, and its quotes are checked against the records. Nothing is sent or blocked, every action is in the analyst log and can be undone, and the main threat, flooding with copies, is shown by **Add 10 copies** leaving the source count at 1. | Shown working, but there is no threats panel on the desk, and pressing a model button sends the records to Google |
| Innovation | Counting origins rather than volume, with the first report drawn on a visible stack of copies, and AI suggestions kept separate from the rules and open to challenge. | Shown working |
| Presentation | The 2:15 script below, with the NCSC problem in the first sentence, one number and one limit. | Rehearse |
| Impact and feasibility | It runs as a hosted website and takes pasted text, JSON, CSV or PDF, and it needs no data beyond the reports an analyst already has. Nothing about cost or scale has been measured, and nobody outside the team has used it. | Not done |

## Spoken pitch (2 minutes 15 seconds)

Start with Registry open on the summary at `/registry/`, the **Read** step showing "22 reports, 1 source". Press **Reset case** in the full desk beforehand if it was used in a rehearsal.

| Time | Who | On screen | What they say |
| --- | --- | --- | --- |
| 0:00 | A | Summary on **Read**, pointing at "22 reports, 1 source". | "Registry answers NCSC problem AI3, how AI can strengthen threat detection, triage and incident response, and the strand it answers is grouping related reports about a possible incident and combining evidence from several sources. Here 22 reports about an invented incident turn out to be 1 source." |
| 0:20 | A | Still on **Read**. | "If an analyst counts those 22 reports as 22 confirmations, the incident lead gets told something is confirmed when it's really one report repeated, and that changes what gets investigated first." |
| 0:35 | B | Press **Show the evidence**, then **Show 20 copies**. | "The first report sits on a stack of copies. Written rules find the links, like one report giving another's address or naming the outlet that published it, and each link shows the exact words it rests on, so the analyst can understand it and challenge it." |
| 0:55 | B | Press **Add 10 copies**. | "Flooding the desk with copies is the obvious way to push a story. Ten more copies make 32 reports, but it's still 1 source and the brief doesn't change." |
| 1:10 | B | Point to the analyst log and undo the last action. | "Every action is in the analyst log and can be undone, and record text is only ever treated as text. Registry doesn't send or block anything." |
| 1:20 | C | Press **Summary**, then **Decide**, then **Open the brief**. | "This is the incident-response support. The brief summarises the evidence, cites the records each statement rests on and says what's still uncertain, and the decision stays with the person accountable for it." |
| 1:40 | C | Stay on the brief. | "A Gemini model only sees the records when someone presses **Ask Gemini** or **Ask the analyst**, its quotes are checked against the records, and its suggestions count for nothing until the analyst accepts them." |
| 1:55 | C | Stay on the brief. | "It isn't alert triage or supply-chain monitoring, and in terms of feasibility we haven't measured cost or scale, and nobody outside the team has used it yet." |
| 2:15 | | Stop and take questions. | |

## 30-second version

Open on the summary. A: "Registry answers NCSC problem AI3 by grouping related reports about a possible incident back to their origin, and here 22 reports are 1 source." B presses **Show the evidence**, then **Add 10 copies**: "Ten more copies make 32 reports and still 1 source, and every link shows the words it rests on." C presses **Decide**, then **Open the brief**: "The brief cites its evidence and states its uncertainty, but we haven't measured cost or scale."

## Likely questions and plain answers

| Question | Answer |
| --- | --- |
| Which part of AI3 is this? | Grouping related activity and combining incomplete evidence from several sources into a pattern no single source shows, plus a brief that supports incident response without hiding uncertainty. It isn't alert triage and it doesn't monitor supply chains. |
| Why should we trust it? | You shouldn't have to. Every link shows the words in the record it came from, similar wording alone is only shown as a possible link and never merged, and the analyst can undo anything. |
| What about the model? | Written rules do the linking. Gemini runs only when someone presses **Ask Gemini** or **Ask the analyst**, its quotes are checked against the records, and nothing counts until the analyst accepts it. The key is on a free tier, so a call can fail, and the rules still run. |
| How would an attacker abuse it? | By flooding it with copies, which doesn't change the source count, or by putting instructions in a record, which is treated as text. They could also write copies with no address, outlet name or repost marker so they look independent, and then Registry shows them as separate sources or possible links. |
| What data leaves the desk? | Links and PDFs are read by our own server, and pressing a model button sends the records to Google's Gemini model. Nothing is sent or blocked on anyone's behalf. All our data is invented. |
| How would it get into real use, and what would it cost? | It runs as a hosted website and takes pasted text, JSON, CSV or PDF. We haven't measured cost or scale, and nobody outside the team has used it, so we can't give those figures. |
| How accurate is it? | On the built-in case the engine found 22 of 22 expected reference links against an answer key the app never reads, and 153 automated tests pass. That's one constructed case, not a general accuracy figure. |
| What did you not get done? | Cost and scale aren't measured, nobody outside the team has used it, odd or broken files haven't been checked on the live site, and it doesn't cover alert triage. |

## If something breaks on stage

If the summary or a button misbehaves, open `/registry/?view=desk` to go straight to the full workspace, and press **Reset case** to get back to 22 reports and 1 source.
If **Ask Gemini** or **Ask the analyst** fails, say the free-tier call failed and the rules are still running, then go on to the brief.
