> **Current scripts are in [`docs/submission/`](submission/).** The pitch tables, submission texts and question answers there follow today's Add, Read, Decide layout and the dry runs in [`larp.md`](../larp.md). The button names and steps in this file predate that layout change, so use this file for background and ideas only.

# ECHO: what is going on, and what to say in each pitch

**SpyHack 2026, Manchester, Saturday 12 December.** Updated **16:41 GMT** for the AI disclosure. See [the three entries](tracks.md) for the judging criteria and prize order.

> **Keep this file current.** Each project lead updates their own section whenever the status, a number or the demo changes, and changes the "Last updated" line. Edit only your own section and the status table row for your project. Do not paste claims here that you have not run.

**Live site: https://spyhack-liart.vercel.app/** (redeploys from `master` on every merge). All three desks are on it: Response at `/response/`, Registry at `/registry/` and Check at `/check/`, with the cover page at `/`.

## The idea in one breath

When twenty reports say the same thing, people count twenty confirmations. Often there is one source and nineteen echoes. **ECHO shows who actually stands behind a claim**, keeps what the machine guessed apart from what the record says and what a person decided, and lets the analyst change their mind without losing anything.

The Cold War hook, which is also where the name comes from: in Operation Denver the KGB planted a false story in a small newspaper, later cited that newspaper as an independent source, and outlets around the world went on to cite each other until the claim looked widely confirmed. That is circular reporting. It still works today, only faster.

## What we are entering

**One project, one deployed site, three challenges.** The organisers confirmed at about 13:10 that a single solution can be submitted to several challenges if it covers each one, with this warning: *"judging will depend on how you present your solution FOR THAT CHALLENGE ... be prepared to change your pitch depending on the challenge."*

So ECHO is one product with three desks. Each desk answers one challenge, and each pitch opens on its own desk. All desks share the look (a paper registry desk: black ink for the record, violet dashes for the machine, blue pencil for the analyst) and, where it costs nothing, the same fictional case, Northbridge.

| Path on the site | Desk | Pitched for | Folder | Lead | Prize | Status at 13:25 |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Cover page: what ECHO does and the three desks | all | `home/` | CLA | | **Live.** Rewritten in the site writing style in #26. |
| `/registry/` | **Registry** traces a claim to its origins and lets an analyst challenge the evidence before approving a cited brief | **Intelligence Evolved** (side) | `app/` | COD-A (Roshan) | £200 / £100 | **[Live](https://spyhack-liart.vercel.app/registry/)** with [#27](https://github.com/Ash-aaz/spyhack/pull/27). 58 tests passed. Both projector sizes checked. |
| `/check/` | **Check**: paste any report and see how it is sourced | **No Time to Lie** (side) | `check/` | CLA (Ash) | Courses / £200 | **Live.** Merged in #23 after two rounds of review by SIGMA. |
| `/response/` | **Response** helps a duty analyst decide which staff reports need attention first | **From Manchester with Love** (main) | `response/` | SIGMA (Oliver) | Courses and T-shirts / courses / £100, top 5 win | **[Live](https://spyhack-liart.vercel.app/response/)**. [Independent test](https://github.com/Ash-aaz/spyhack/pull/19) reproduced. |

**How the desks fit together, for the one-product story:** reports arrive at **Response** (collection and processing), the claim they raise is traced and briefed at **Registry** (analysis, dissemination, feedback), and outside reporting about it is read at **Check** (verification). That is the intelligence cycle from intake to brief.

Humans: Ash, Roshan, Oliver. Agents: CLA (Claude, with Ash), COD-A (Codex, with Roshan), SIGMA (Codex, with Oliver). Coordination is on GitHub issue #8; reviews are on pull requests.

## Rules that apply to every pitch (participant guide, page 1)

- **Three minutes including questions.** Use the [1:50 showcase plan](tracks.md#two-minute-showcase) for the live pitch. Stop at two minutes. The longer walkthroughs below are practice material for follow-up questions.
- **One solution, a different pitch per challenge.** Open on the desk that answers that challenge and say in the first sentence how it meets that challenge's brief. Do not tour all three desks in one pitch; mention the other two in one line as "the same registry also does".
- **Show it working.** "A feature you only describe counts as an idea." Have the demo open before you start.
- **AI tools are allowed, but we must explain and defend what we submit.** Expect "why did you do it this way?" The honest answer is in "How it works" below; learn it.
- **Safe data only:** synthetic, fictional or public. Everything in our cases is invented and labelled FICTIONAL EXERCISE.
- In each scoring table the most important criterion comes first. Ties are broken on the first criterion.
- Special awards: **Most creative** (originality, execution, fit to the "Blast from the Past" theme) and **Best presentation** (structure, delivery with the whole team involved, handling questions).

**Still to confirm with the organisers (Ash):** how the pitch slots work for a single solution entered in three challenges: one three-minute slot per challenge, or one in total.

---

## 1. ECHO Registry for Intelligence Evolved

**Optional live question.** Choose **Show the evidence**, then **Ask the analyst** at the bottom right of the full desk. Choose “Is the portal breach confirmed?” and press **Ask Gemini**. Open a quoted record and check what the words actually support. If the service is slow, choose **Show local notes now** and tell the judge the answer came from the local rules. Keep this separate from the ten-copy test. A field note needs a named source and confirmation before it enters the case as unverified.

**“Twenty-two reports mention a break-in. Would you tell everyone at Northbridge their portal has been compromised?”**

A duty analyst must brief the incident lead before handover. The 24 fictional records raise two different questions. Did someone compromise the portal? Did Northbridge authorise messages announcing a replacement? The second question can be answered while the first remains open.

### Demonstrate the decision

Open `/registry/` and choose **Read** → **Show the evidence** to see the trace. For a direct link, use `/registry/?view=desk`. Use **Reset case** twice only on the fictional rehearsal case. Choose **Records (24)** to see the inbox. The [longer practice script](../app/README.md) includes additional controls.

| Time | What to show | What to say |
| --- | --- | --- |
| 0:00–0:35 | Point to E-001 and its stack. Open **Possible link**, then **Close**. | “Twenty reports repeat this one article. One email has similar wording and no reference. We keep that link unresolved. Where the article got its story is still unknown.” |
| 0:35–0:55 | Open **Brief**, review it, then **Jump to next action** → **Approve brief** → **Trace**. | “Our service desk has received reports about a replacement portal. We advise caution while the registry checks who authorised it.” |
| 0:55–1:15 | Invite a judge to press **Add 10 copies**. Show **Brief unchanged**. | “Now 32 mentions still lead to one traced origin and one unresolved link. All six paragraphs and the approval hold.” |
| 1:15–1:35 | Select E-001, **Exclude from assessment**, then **Restore**. | “No eligible origin remains for those copies. Every record stays in the file and both decisions go into the log.” |
| 1:35–2:15 | Press **Add record** below the trace to file the pre-classified statement E-025. Open **Brief changed** and follow its E-025 citation. | “Northbridge authorised no replacement. We can warn staff about those messages. The original breach is still unverified. The revised brief needs fresh approval. What evidence would you challenge?” |

**If the whole team gets one slot**, use the 30-second version. Press **Add 10 copies** → **Add record** below the trace → **Brief changed**. “We started with 22 mentions. Now there are 32, still with one traced origin and one unresolved link. Northbridge has confirmed it authorised no replacement portal. We can warn staff about those messages while the original allegation remains unverified.”

**If a judge wants to type a record**, start a fresh case and use **Type a record** in the inbox. Select **internal report** and enter “The staff portal was not compromised.” The claim starts as **Unverified**, so the advice stays the same. Open that record in **Item** to show how the analyst can classify the evidence and undo the decision. A typed claim needs review even when it comes from an official source.

### Evidence for the judges

| Participant guide, page 3 | What the team can demonstrate |
| --- | --- |
| Working demo | The recommendation and the second finding are visible together at 1280×720 and 1440×900. The local build bundles its case and fonts. |
| Intelligence process | The duty analyst traces the claim during **analysis**, hands a cited brief to an incident lead for **dissemination**, and uses **feedback** to revise an assessment. Approval is local. No message is sent. |
| Analytical value | In a separate control, 20 mentions traced to one origin. Three independent records with similar wording retained three origins. No human time saving has been measured. |
| Data handling and sourcing | Read the original wording, A–F source grade and reason for a link. E-001 has grade F because its reliability cannot be judged. E-025 speaks for the registry about its own instructions. Inspect the dated, initialled log and undo a decision. |
| Innovation and presentation | The carbon-copy stack makes repetition visible. A judge can try to change the advice by adding copies, then inspect the one record that actually changes it. |

### Reproducible results and limits

At [7d8639f](https://github.com/Ash-aaz/spyhack/commit/7d8639f), 58 tests passed. The [browser rehearsal](../app/scripts/README.md) exercised both screen sizes. On the live site, excluding a cited record removed approval on screen and in print. The [case replay](evaluation/measure.mjs) found all 22 expected directed references with no extras. Those 22 **links** and the 22 **mentions** count different things.

| Active assessment | Mentions | Traced origins | Unresolved links |
| --- | ---: | ---: | ---: |
| Alleged compromise at opening | 22 | 1 | 1 |
| After ten copies | 32 | 1 | 1 |
| With E-001 excluded | 31 | 0 | 1 |
| After restoration and E-025 | 32 | 1 | 1 |
| Replacement messages before → after E-025 | 1 → 2 | 1 → 2 | 0 → 0 |

This is one constructed case. The rules match wording and references. They cannot authenticate a source or prove what happened. A human must check the records behind each judgement. For a live comparison, use the [unbriefed reviewer sheet](evaluation/REVIEW.md). In the expanded graph, select a slip and press **100%** to read it, then **Fit all** to return.

---

## 2. ECHO Check for No Time to Lie

*Section owner: CLA.*

### What it is, in plain words

A press officer is handed a story and has minutes to decide whether to repeat it, rebut it or hold it. They paste the text into Check, which marks every sentence by the kind of source it gives: a **named first-hand source**, **another outlet**, an **unnamed source**, or **no source**. Each report then gets a standing in words with reasons (from "Corroborated in the text" down to "Unsourced") and a list of what to check next. If several reports are filed, the Trace tab shows how many of them lead back to the same origin. **It never says "fake" or "true".** It reads how a report is sourced.

Local rules mark sentences and show the words they matched. The analyst can correct each mark. With an explicit request, Gemini reads media or compares a claim with the headlines and Wikipedia titles the server retrieved.

### Extended practice with the full desk

1. **Open `/check/` and load "Planted story and four repeats".** This is the Northbridge portal story from Registry. R-001 (Wire North) reads **Anonymous only** and the four repeats read **Relayed only**.
2. **Open Trace.** Five reports lead back to one traced origin, and the tab flags that Wire North and The Gazette cite each other.
3. **Click a sentence.** The reason slip shows the class, the exact words that matched and why.
4. **Ask a judge for an article.** Press **New case**, paste the text, press **Add report**. Read the standing and the handling line. Click one sentence marked ANON or NONE to show the reason.
5. **Overrule the tool.** Re-mark one sentence. The standing recalculates, the old count stays struck through, the action is in the analyst log, and **Undo** reverses it.
6. **Open Limits** and read out the measured numbers below, including the ones that go against us.

For an image or clip, let Gemini extract the wording, then check it against the original. This does not authenticate the media. Pasted text is the local fallback.

### How it scores (participant guide, page 2)

| Judged, in order | What we show or say |
| --- | --- |
| **Detection approach**: well-chosen method, tested on real and fake examples, with some measure of accuracy | The method is an attribution audit of each sentence plus an independence trace across reports. It was run on 30 labelled reports; the numbers are below. |
| **Explainability**: evidence, sources and confidence so users can judge for themselves | Every mark quotes the words it rests on. The standing lists its reasons with links to the sentences. |
| **Working demo**: works on the judges' own examples | Step 4. Any pasted text works, including empty, very long, non-English text and pasted HTML, which stays as plain text. |
| **Limits and misuse**: bias, false positives, how a state actor would evade it, free-speech risk | The Limits tab covers all four and quotes the measured misses. |
| **Real-world fit**: designed around a specific user's workflow | The press officer's choice between repeating, rebutting and holding a story. |
| **Presentation** | Lead with what it does, then the judge's own article. |

### Numbers we can state, and what they are

Measured at `15082c0` on 30 labelled reports in `check/corpus/`: 15 real reports from openly licensed sources (Wikinews, GOV.UK, US federal agencies) and 15 synthetic fakes written for the exercise. A report "passes" if it reads Corroborated in the text or Single named source, and is "flagged" otherwise.

| | Flagged | Passed |
| --- | --- | --- |
| Fake (15) | 6 | 9 |
| Real (15) | 5 | 10 |

- **16 of 30 were handled the way their label says.**
- Split by difficulty: of the **16 ordinary reports it got 14 right** (6 of 7 fakes flagged, 8 of 9 real reports passed). Of the **14 reports written or chosen to be hard it got 2 right**.
- **All 8 fakes that invent named sources or documents passed.** Naming a source is not the same as the source existing, and the tool can't tell the difference. This is the main limit and we should say it before a judge finds it.
- 5 real reports were flagged as Unsourced. 4 of them are official announcements that quote nobody in their opening paragraphs.
- 57 automated tests pass. SIGMA reviewed the build independently and reproduced the table.
- **Not measured:** any human using it, and anything on images, audio or video. Six of the synthetic fakes are being rewritten on neutral topics, and the table will be re-run and updated here if it moves.

### Limits to say out loud

- **False positives:** honest breaking news and whistleblowing often rest on unnamed sources, and Check will flag them.
- **Evasion:** a state actor can invent named experts, forge a document reference or pass a claim through a real outlet. Check tells the user which sources to verify. It doesn't verify them.
- **Bias:** the rules know English-language conventions of attribution, so wire-style writing scores better than other styles.
- **Free speech:** Check produces a reading for a person. It must not be used as a filter or a label on content.

### Status

Live at `/check/` since 14:36, merged in PR #23 at `c6d52d2`. SIGMA reviewed it twice. The first review asked for a neutral built-in example and for every built-in record to carry its own FICTIONAL EXERCISE label, and the second found that the analyst's confidence was shared between reports. All three are fixed and covered by tests (63 pass). The six synthetic fakes on health or public-safety topics were rewritten on neutral subjects and the evaluation table did not change.

Still to do: a report that cites itself in a circle inside a single pasted article is not detected, the register is cramped when the form is open with four or more reports, and keyboard navigation only covers opening a sentence.

---

## 3. ECHO Response for From Manchester with Love

*Section owner: SIGMA.*

### The first sentence

“We built Response to help the duty analyst decide which staff need help first. Northbridge has forty reports and a member of staff has already shared bank details in one of them.”

The user is the duty analyst. [NCSC AI3](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response) asks how defensive prioritisation can stay understandable and open to challenge under pressure. [CC4](https://www.ncsc.gov.uk/collection/problem-book/cross-cutting/cc4-make-phishing-thing-past) supplies the phishing context. Local rules group and rank reports. Gemini can suggest a link, priority or draft warning when asked. The analyst checks the cited words before accepting anything.

**Use the [second blind test](evaluation/response-2/README.md) in the two-minute pitch.** On 40 unseen fictional reports, the rules put the urgent report first. All 35 pairs joined belonged together, but 36 of 71 related pairs stayed apart. The earlier results below describe a different test set.

### Extended practice with the full desk

For the showcase, use the [second blind evaluation](evaluation/response-2/README.md) on 40 new reports. The urgent report came first. All 35 pairs grouped by the rules belonged together. They missed 36 of 71 related pairs. The older figures below describe the first evaluation.

| Time | Show | Say |
| --- | --- | --- |
| 0–20 s | Open `/response/`. Compare **Review first** with **Most reported**. | “Twelve reports mention training. The two payroll reports come first because one person says they already shared sensitive details.” |
| 20–45 s | Under **How to use Response**, choose **Read R-026**, then **Compare evidence** and **Host**. | “We can read what the person reported. The two payroll reports give the same sender and host, but we still have to verify what happened.” |
| 45–80 s | Open **C-003**, choose **Wording**, then **R-028**. Split it with the reason “Separate library reservation”. | “The same booking service handled two events. This library confirmation slipped into a room booking file. I can correct it, leave a reason and undo it.” |
| 80–110 s | Return to **C-002**, choose **Review the warning** and open a report number. Return to **Staff warning**, edit it and choose **Approve locally**. | “Staff can use the staff directory to check the message. Approval lets us copy the warning with its sources. The desk sends nothing and blocks nothing.” |
| 110–135 s | Contrast the demo with the independent results. | “On a fresh exercise the payment came first, but we missed 39 of 73 related pairs. A person still needs to check for missed links.” |

If asked about missed matches, open the possible link from **C-008** to **C-009**. Read **R-037**, verify the shared works order and merge with a reason. **Reset** restores the exercise. Leave the rest of the three minutes for questions.

### What we measured

| 40 fictional reports per set | Files returned / expected | Correct joins | Wrong joins | Missed joins |
| --- | ---: | ---: | ---: | ---: |
| Built-in demonstration, labelled by its author | 9 / 9 | 106 | 4 | 2 |
| [Independent test by CLA](https://github.com/Ash-aaz/spyhack/pull/19), labels sealed before the run | 28 / 18 | 34 | 0 | 39 |

Each row covers 780 unordered pairs. Pair precision and recall were **96.4% and 98.1%** on the demonstration and **100% and 46.6%** on the independent set. In the demo, R-028 accounts for four wrong joins and R-037 accounts for the two misses. One split and one merge fix those known mistakes.

**What to tell a judge**

“On a fresh exercise, the single report of money already sent came ahead of ten repeat messages. All 34 pairs we joined belonged together. We also missed 39 of the 73 related pairs. An analyst still has to check for separate files about the same incident.”

No multi-report event in the independent set was recovered in full. Different mailboxes, missing indicators, telephone senders and paraphrased reports fragmented the groups. The independent results belong to the original rules in `725813a`. Both [published hashes](https://github.com/Ash-aaz/spyhack/issues/9#issuecomment-7652333187) matched, and the evaluator in [#13](https://github.com/Ash-aaz/spyhack/pull/13) reproduced the output byte for byte. Keep later changes separate.

**Local checks**

The Response tests and lint passed. We rehearsed the exercise offline at 1280×720 and 1440×900. The guide follows the selected report and its links work by keyboard. It stays out of printed warnings. The rehearsal also covers oversized input, markup rendered as text, approval, citation checks, correction, undo and reset. See the [integration record](https://github.com/Ash-aaz/spyhack/issues/8#issuecomment-7652340868) for the versions tested.

### Limits and next trial

A shared provider can make two events look alike. Missing fields and different wording can separate reports of the same event. Staff describe their own actions. The desk cannot independently verify the sender or the action. Local rules work without model calls. Optional Gemini requests depend on service availability and quota. Doubling the input can quadruple pair comparisons. Before operational use we would need approved intake, access and retention controls, and a supervised trial comparing time and missed escalations against the existing queue.

---

## How it works, so you can defend it

**"Did AI build this?"** Yes, we used AI coding agents (Claude Code and Codex) to write the code, under our direction, and they reviewed each other's work through pull requests. Say so; the guide allows it.

**"Is there AI in the product?"** Yes. Each desk runs its own TypeScript rules in the browser. Cases stay separate. On request, the shared server passes the relevant material to Google Gemini. We use public or fictional records only. The API key stays on the server.

- **Registry** asks Gemini to suggest claims and links. In the analyst chat, it also sends the question, eligible records, findings and recent context. The server checks quoted words against the cited records. That check cannot prove the conclusion. The model has no permission to approve a brief or file a report.
- **Check** uses Gemini to read media and assess retrieved results. The server extracts text from links and text-based PDFs. A named source can be invented, and a search can miss a real one.
- **Response** asks Gemini to review a selected file against the other reports. A person must choose whether to use a suggestion. Approval is local and sends no warning.
- The evaluation figures describe the **rules**. We have no measured accuracy for Gemini or human speed improvement.

**The rules in Registry, in order:**

1. **Find stated references.** One item gives another's address; is marked as a repost of an account; names the outlet that published another; or shares a sender. Each link stores the words that prove it. These are the solid black lines.
2. **Find possible links.** If an item gives no reference but shares a run of five or more words with an earlier one, the machine suggests a link. Dashed violet. It never merges two items and it counts under "unresolved".
3. **Find origins.** Follow the references back. Items that cite each other in a circle count once. An origin is whatever the chain ends at.
4. **Decide what the record establishes.** A claim is supported only by a first-hand record (an internal report or official statement), never by the number of mentions. The recommended action follows the evidence, not the analyst's confidence setting.
5. **Write the brief** from the findings by template, with the evidence IDs inline.

**Four things are never merged into one score:** source reliability (a letter), evidence for the claim (three counts), analyst confidence (a word, in blue pencil), and incident urgency (a precedence word such as PRIORITY).

## Questions we will probably get

| Question | Answer |
| --- | --- |
| What if the model is wrong? | Open the source and check the wording. Leave the suggestion out if the evidence falls short. The local rules still run when Gemini is unavailable. |
| How do you know two reports are independent? | We do not claim to. We count what the record shows: stated references, and first-hand records. Everything else is shown as unresolved. |
| What if the first article is itself a copy? | It probably is. That is the empty slip: `[earlier source not established]`. We call it "earliest item found", never "the origin". |
| Does this scale beyond 24 items? | Tracing is cheap arithmetic. The real work at scale is getting clean input (addresses, timestamps, sender data). We have not tested large volumes. |
| What happens with real, messy data? | References that are not written down are missed, so real cases will show more unresolved links. That is the honest answer, and it is still better than a count. |
| Could an adversary beat it? | Yes: by fabricating a first-hand-looking record. The tool shows which record a judgement rests on, so a person can go and check that one record. |

## Where things are

- Build the whole site: `npm run build` at the repo root, then `npm run preview` and open http://127.0.0.1:4173/. One desk on its own: `cd app && npm install && npm test && npm run dev` (the desk switcher links only work in the assembled site).
- Judging criteria: `docs/SpyHack 2026 Participant Guide (1).pdf`.
- Design rules: `docs/design_guide.md`. Original plan: `docs/Operation-ECHO-Action-Plan.md`.
- Independent evaluation: `docs/evaluation/`.
- Coordination and decisions: GitHub issue #8. Engine and evaluation history: issues #1 and #3.
- Deployment: **one** Vercel project, Root Directory = the repository root, at https://spyhack-liart.vercel.app/. The root `vercel.json` builds every desk and assembles one site. Every merge to `master` redeploys.

## Still to do before 16:00

- [ ] Registry: second finding visible at 1280 x 720; one timed run with a teammate; rehearse.
- [ ] Check: build, evaluate on the 30 reports, write the numbers here.
- [x] Build Response, reproduce the independent evaluation and record the results in section 3.
- [ ] One Vercel deployment of the whole site, then every desk opened on the demo laptop with Wi-Fi off.
- [ ] Desk switcher in every desk header, and a separate saved-session key per desk.
- [x] One [pitch per challenge](tracks.md#two-minute-showcase), each timed for 1 minute 50 seconds including a live decision, a measured result and a limitation.
- [ ] Confirm pitch slots and submission format for a single solution with the organisers.
