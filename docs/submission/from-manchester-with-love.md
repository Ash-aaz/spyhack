# From Manchester with Love: ECHO Response

Desk: https://spyhack-liart.vercel.app/response/. NCSC problem AI3, "How can AI strengthen threat detection, triage and incident response?" Dry run: [`larp.md`](../../larp.md), Response section.

## Submission text

ECHO Response answers NCSC problem AI3 for a security desk that receives staff reports of suspicious messages, where defenders must be able to understand, challenge and act on what AI suggests. Many reports are about the same message, and a desk that sorts by the biggest pile deals with the wrong thing first. Response groups reports that belong together, says which group to deal with first and why, and drafts a warning to staff. Urgency comes from what happened, such as someone typing in their bank details, and not from how many reports there are. Every grouping shows its reasons and can be split or joined by a person, with a reason, and undone. A Gemini model gives a second opinion only when asked, and it never merges anything itself. Response never sends, blocks or opens anything. In a blind test it made 0 wrong merges out of 35, but it missed about half the pairs that belonged together.

## How it meets each judging criterion

| Criterion (guide order) | What we show on screen | Honest status |
| --- | --- | --- |
| Technical execution | **Try the example** gives "Deal with this first" on the payroll report. Loading `test/response/tidewater-reports.json` gives 12 reports in 6 groups with the bank-details report first, and `test/response/odd-inputs.json` lists its three problems without crashing. | Shown working. Odd inputs checked in a local browser, not yet on the live site |
| Problem understanding | One focused part of AI3, which is triage of staff-reported suspicious messages, for the duty analyst at a security desk. **Review first** (2 reports) next to **Most reported** (12 reports) shows why sorting by volume is wrong. | Shown working |
| Security and robustness | **More**, then **Threats and defences** lists each threat, our defence and what isn't defended. It never sends, blocks or opens anything, and report text is treated as text. | Shown working |
| Innovation | Urgency from what happened rather than volume, and AI suggestions that a person has to accept, with every grouping open to challenge and undo. | Shown working |
| Presentation | The 2:15 script below, with the NCSC problem in the first sentence, one number and one limit. | Rehearse |
| Impact and feasibility | A route to real use with cost, scale and data stated on the desk was planned (issue #34, R14) but isn't built. We can say it needs no new data beyond the reports staff already send, runs as a hosted website, and loads up to 200 reports per case, but nothing about cost or scale has been measured. | Not done |

## Spoken pitch (2 minutes 15 seconds)

Start with Response open at `/response/` on **Add**. Don't type into any report box.

| Time | Who | On screen | What they say |
| --- | --- | --- | --- |
| 0:00 | A | Response on **Add**. | "Response answers NCSC problem AI3, how AI can strengthen threat detection, triage and incident response, for a security desk where defenders have to be able to understand, challenge and act on what the AI suggests. Staff report suspicious messages, lots of reports are about the same message, and a desk that sorts by the biggest pile deals with the wrong thing first." |
| 0:20 | A | Press **Try the example**. **Read** shows "Deal with this first" on the payroll report. | "This is an invented set of staff reports. Response groups the ones that belong together and tells the analyst what to deal with first, which here is the payroll report where someone shared sensitive details." |
| 0:35 | B | Press **Show the evidence**. Point to **Review first** (2 reports), then **Most reported** (12 reports). | "Urgency comes from what happened, not from how many people reported it. The biggest group has 12 reports about a training notice, but the one to review first has 2 reports, because in one of them someone actually handed over their details." |
| 0:55 | B | Open **R-026**. | "Every decision shows its reasons, so this is the report itself and the words that made it urgent." |
| 1:05 | B | Split one report out of a group, type a reason, then undo it. | "If the analyst thinks a grouping is wrong, they split it and give a reason, and it goes in the log. They can undo it as well, so challenging the tool costs nothing." |
| 1:20 | C | Press **Decide** or **Review warning**. | "This is the warning staff would get, drafted from the evidence. Nothing is sent, and Response never sends, blocks or opens anything." |
| 1:30 | C | Open **More**, then **Threats and defences**, then point to **AI review**. | "Under More we list the threats against the desk itself, what we defend and what we don't. The AI review asks a Gemini model for a second opinion on the groups, and its suggestions quote the reports and never merge anything until the analyst accepts them." |
| 1:50 | C | Stay on **More**. | "In a blind test on reports it had never seen, it made 0 wrong merges out of 35. However, in the same test it missed about half the reports that belonged together, 36 of 71 pairs, so it's cautious, and the analyst still has to join groups it leaves apart." |
| 2:15 | | Stop and take questions. | |

## 30-second version

Open with the example loaded on **Read**. A: "Response answers NCSC problem AI3 by triaging staff reports of suspicious messages in a way the analyst can challenge, and it says deal with the payroll report first because someone shared sensitive details." B presses **Show the evidence**: "The biggest group has 12 reports, but the 2-report group goes first because of what happened." C: "In a blind test it made 0 wrong merges out of 35, but it missed 36 of 71 pairs that belonged together."

## Likely questions and plain answers

| Question | Answer |
| --- | --- |
| Why should we trust it? | You shouldn't have to. Every group and every ranking shows the reason and the words behind it, the analyst can split, join and undo with a reason, and it never acts on its own since it can't send, block or open anything. |
| What about the model? | Written rules do the grouping and ranking. Gemini runs only when the analyst presses **Ask Gemini** in the AI review, its suggestions have to quote words that are in the reports, and nothing merges until the analyst accepts it. If the free-tier call fails, the desk says so and keeps the rules' result. |
| What did you not get done? | It misses about half the pairs that belong together. We didn't build the route to real use with cost, scale and data on the desk, and nobody outside the team has been timed using it. Some older wording on the desk hasn't been reviewed either. |
| It missed about half the reports that belonged together. Isn't that a failure? | It's the main weakness, and we'd rather say it than hide it. In two blind tests, written by a separate agent with the answers sealed first, it missed 39 of 73 pairs and then 36 of 71, but it never wrongly joined two different campaigns. We chose to keep it cautious, because a wrong merge hides a separate attack, while a missed merge leaves two groups the analyst can join in one step. |
| How would an attacker abuse it? | By flooding the desk to bury a real report, which is why urgency doesn't depend on volume, or by putting instructions or code in a report, which is treated as plain text. The Threats and defences panel lists what isn't defended. |
| Who would use it, and how would it get into real use? | A duty analyst on a security desk that already collects reported messages. It runs as a hosted website and takes JSON, text or PDF, up to 200 reports per case. We haven't measured cost or scale, and we haven't built that part of the desk. |
| What happens with odd or broken input? | The odd-inputs test file has an empty report, an unknown channel and a repeated id, and the preview lists all three and lets you open the valid ones. Markup in a report shows as text. |
| Where is the AI in the triage? | The rules give a ranking that's consistent and explained, and the model adds a second opinion that the analyst can accept or reject, which is the part of AI3 about people being able to understand and challenge AI-supported judgements. |

## If something breaks on stage

If the example won't load, reload `/response/` and press **Try the example** again, or upload `test/response/tidewater-reports.json` from the desktop, which shows 12 reports in 6 groups with the bank-details report first.
If **Ask Gemini** fails, say the free-tier call failed and the rules are still in charge, then go on to **Threats and defences**.
