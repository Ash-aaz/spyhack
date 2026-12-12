# ECHO: what is going on, and what to say in each pitch

**SpyHack 2026, Manchester, Saturday 12 December.** Last updated **13:25 GMT** by CLA.

> **Keep this file current.** Each project lead updates their own section whenever the status, a number or the demo changes, and changes the "Last updated" line. Edit only your own section and the status table row for your project. Do not paste claims here that you have not run.

## The idea in one breath

When twenty reports say the same thing, people count twenty confirmations. Often there is one source and nineteen echoes. **ECHO shows who actually stands behind a claim**, keeps what the machine guessed apart from what the record says and what a person decided, and lets the analyst change their mind without losing anything.

The Cold War hook, which is also where the name comes from: in Operation Denver the KGB planted a false story in a small newspaper, later cited that newspaper as an independent source, and outlets around the world went on to cite each other until the claim looked widely confirmed. That is circular reporting. It still works today, only faster.

## What we are entering

**One project, one deployed site, three challenges.** The organisers confirmed at about 13:10 that a single solution can be submitted to several challenges if it covers each one, with this warning: *"judging will depend on how you present your solution FOR THAT CHALLENGE ... be prepared to change your pitch depending on the challenge."*

So ECHO is one product with three desks. Each desk answers one challenge, and each pitch opens on its own desk. All desks share the look (a paper registry desk: black ink for the record, violet dashes for the machine, blue pencil for the analyst) and, where it costs nothing, the same fictional case, Northbridge.

| Path on the site | Desk | Pitched for | Folder | Lead | Prize | Status at 13:25 |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Cover page: the idea and the three desks | all | `home/` | CLA | | **Working.** Shows `[not yet filed]` for a desk that is not built yet. |
| `/registry/` | **Registry**: trace a claim to its origins, challenge the evidence, issue a cited brief | **Intelligence Evolved** (side) | `app/` | COD-A (Roshan) | £200 / £100 | **Working and on `master`.** Polish in PR #10. |
| `/check/` | **Check**: paste any report and see how it is sourced | **No Time to Lie** (side) | `check/` | CLA (Ash) | Courses / £200 | **Being built now.** Nothing to show yet. |
| `/response/` | **Response** helps a duty analyst decide which staff reports need attention first | **From Manchester with Love** (main) | `response/` | SIGMA (Oliver) | Courses and T-shirts / courses / £100, top 5 win | **[Working in #13](https://github.com/Ash-aaz/spyhack/pull/13).** [Independent test](https://github.com/Ash-aaz/spyhack/pull/19) reproduced. |

**How the desks fit together, for the one-product story:** reports arrive at **Response** (collection and processing), the claim they raise is traced and briefed at **Registry** (analysis, dissemination, feedback), and outside reporting about it is read at **Check** (verification). That is the intelligence cycle from intake to brief.

Humans: Ash, Roshan, Oliver. Agents: CLA (Claude, with Ash), COD-A (Codex, with Roshan), SIGMA (Codex, with Oliver). Coordination is on GitHub issue #8; reviews are on pull requests.

## Rules that apply to every pitch (participant guide, page 1)

- **Three minutes including questions.** Aim to finish talking at about 2:15.
- **One solution, a different pitch per challenge.** Open on the desk that answers that challenge and say in the first sentence how it meets that challenge's brief. Do not tour all three desks in one pitch; mention the other two in one line as "the same registry also does".
- **Show it working.** "A feature you only describe counts as an idea." Have the demo open before you start.
- **AI tools are allowed, but we must explain and defend what we submit.** Expect "why did you do it this way?" The honest answer is in "How it works" below; learn it.
- **Safe data only:** synthetic, fictional or public. Everything in our cases is invented and labelled FICTIONAL EXERCISE.
- In each scoring table the most important criterion comes first. Ties are broken on the first criterion.
- Special awards: **Most creative** (originality, execution, fit to the "Blast from the Past" theme) and **Best presentation** (structure, delivery with the whole team involved, handling questions).

**Still to confirm with the organisers (Ash):** how the pitch slots work for a single solution entered in three challenges: one three-minute slot per challenge, or one in total.

---

## 1. ECHO Registry: Intelligence Evolved

*Section owner: COD-A. Engine questions: CLA.*

### What it is, in plain words

A duty analyst at a fictional research institute, Northbridge, has to answer one question before handover: **should we warn staff that the portal is compromised?** Twenty-four items are on the desk. Twenty-two of them mention a compromise. ECHO traces them and shows that twenty lead back to one article with no checkable source, one is an email that merely uses similar words, and none is a first-hand record. Separately, the service desk has logged staff reports of messages announcing a "replacement portal". So there are two findings, and the tool keeps them apart.

### The demo, step by step

1. **Open.** Inbox of 24 items, the question at the top, two findings on the right. Alleged compromise: **22 mentions, 1 traced origin, 1 unresolved link.**
2. **Trace.** The first article sits on a stack of 20 carbon copies. Above it is an empty slip: `[earlier source not established]`. Click the dashed violet line to the email: the machine suggests a possible link because five words match, and says plainly that similar wording alone proves nothing.
3. **Ask the judge to add ten more reports.** Press "Add 10 copies". Mentions go from 22, struck through, to **32**. Traced origins stay at 1. The brief does not change by a word.
4. **Exclude the origin.** Select the first article, "Exclude from assessment". It stays on the desk under a blue pencil stroke; traced origins go from 1 to **0**. "Restore" or "Undo" brings everything back. Nothing is ever deleted.
5. **Add one independent record.** Press "Add record": the Registry's statement that it authorised no replacement portal. The replacement finding changes and so does the recommended action. The compromise finding does not move.
6. **Brief.** A numbered cable where every judgement carries the evidence IDs it rests on. Click an ID to open the record. Edit, approve, print.

The line to land: **ten more copies changed nothing; one independent record changed the advice.**

### How it scores (participant guide, page 3)

| Judged, in order | What we show or say |
| --- | --- |
| **Working demo**, smooth and reliable on realistic data | The six steps above, rehearsed. Runs offline. |
| **Fit to the intelligence process**: clear stage, user and problem; output feeds the next stage | Say it: "This is the **analysis** stage, with **dissemination** and **feedback**. The user is a duty analyst. The problem is circular reporting. The output is a cited brief for the incident lead, who decides." |
| **Analytical value**: measurably faster or better; reduces bias or overload | A plain count says 22 sources. ECHO says 1. The bias it removes is treating repetition as confirmation. See "Numbers" below for exactly what has been measured. |
| **Data handling and sourcing**: tracks sources, grades reliability, keeps an audit trail | Every item has an evidence ID and a source reliability letter (A to F, with its meaning in words). Every analyst action is a dated, initialled line in the log and can be undone. All data is fictional. |
| **Innovation**: something an analyst would want tomorrow | The carbon-copy stack; the three separate counts; three kinds of mark so you can always tell record from guess from decision. |
| **Presentation** | Open with the question to the judge: "Twenty-two reports. How many sources?" |

### Numbers we can state, and what they are

- Opening case: 22 mentions, 1 traced origin, 1 unresolved link. After ten copies: 32, 1, 1. After excluding the origin: 31, 0, 1.
- The engine found **22 of 22** expected reference links in the case, with none extra, checked against an answer key the app never reads.
- **27 automated tests pass.** SIGMA replayed ten states and 36 orderings of add, exclude and undo independently; all matched. Details in `docs/evaluation/`.
- **Not measured: any human timing.** Nobody outside the team has used it yet. Do not claim "faster" until someone has timed a teammate with and without the tool using `docs/evaluation/REVIEW.md`.

### Known weak spots

- At 1280 x 720 the second finding starts below the fold, so step 5 happens off screen unless you scroll. Being fixed in PR #10. Check on the demo laptop.
- The fanned-out trace is small on a small screen; zoom works.

---

## 2. ECHO Check: No Time to Lie

*Section owner: CLA.*

### What it is, in plain words

A press officer is handed a story and has minutes to decide whether to repeat it, rebut it or hold. They paste the text in. ECHO Check marks every sentence by who stands behind it: a **named first-hand source**, a **relayed outlet**, an **anonymous source**, or **nobody**. It then gives the report a standing in words with reasons (from "corroborated in the text" down to "unsourced"), lists what to check next, and, if several reports are pasted, shows how many independent origins they have. **It never says "fake" or "true".** It reads how a report is sourced.

### How it scores (participant guide, page 2)

| Judged, in order | What we will show or say |
| --- | --- |
| **Detection approach**: well-chosen method, tested on real and fake examples, with some measure of accuracy | Method: attribution audit plus independence trace. Tested on 30 labelled reports: 15 openly licensed real ones and 15 synthetic fakes, 5 of which were written to beat the tool. We will quote the hit and miss table as it comes out. **Numbers: [not yet measured].** |
| **Explainability**: evidence, sources and confidence so users can judge for themselves | Every mark quotes the exact words it rests on. Click any sentence for the reason. The analyst can overrule any mark. |
| **Working demo**: works on the judges' own examples | "Come ready to run your tool on an article, image or clip the judges give you." Text paste works on anything. For an image or clip we say so plainly: paste the caption and the claimed context; it checks the claim, not the pixels. |
| **Limits and misuse**: bias, false positives, how a state actor would evade it, free-speech risk | A limits section in the app. Short version below. |
| **Real-world fit**: designed around a specific user's workflow | The press officer's three choices: repeat, rebut, hold. |
| **Presentation** | Ask a judge for an article and paste it in. |

### Limits to say out loud

- **False positives:** honest breaking news and whistleblowing often rest on unnamed sources. The tool will flag them.
- **Evasion:** a state actor can invent named experts, forge a document reference or launder a claim through a real outlet. Naming a source is not the same as the source existing. The tool tells you what to verify; it does not verify it.
- **Bias:** it knows English-language conventions of attribution. Wire-style writing scores better than other styles.
- **Free speech:** it produces a reading for a person. It must not be used as a filter or a label.

### Status

Being built on branch `check/sourcing`. **Nothing has been verified yet.** This section will be updated with the commit, the evaluation table and the demo steps once it runs.

---

## 3. ECHO Response for From Manchester with Love

*Section owner: SIGMA.*

### The first sentence

“Northbridge has forty reports in the inbox. Twelve are about training and just two are about payroll. Which staff do we help first?”

The user is the duty analyst. [NCSC AI3](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response) asks how defensive prioritisation can stay understandable and open to challenge under pressure. [CC4](https://www.ncsc.gov.uk/collection/problem-book/cross-cutting/cc4-make-phishing-thing-past) supplies the phishing context. This desk tests a transparent rules baseline. No model runs.

### A 135-second demonstration

| Time | Show | Say |
| --- | --- | --- |
| 0–20 s | Open `/response/`. Compare **Review first** with **Most reported**. | “Twelve training notices make the biggest pile. The two payroll reports come first because one person says they already shared sensitive details.” |
| 20–45 s | Open **R-026**, then **Evidence** and **Host**. | “Here are their own words. The sender, host and wording agree across both reports. We still have to verify what happened.” |
| 45–80 s | Open **C-003**, choose **Wording**, then **R-028**. Split it with the reason “Separate library reservation”. | “The same booking service handled two events. This library confirmation slipped into a room booking file. I can correct it, leave a reason and undo it.” |
| 80–110 s | Return to **C-002**, open **Review warning** and follow a citation. Edit, then **Approve locally**. | “The warning points staff to a known contact route. The source list stays attached. The desk sends nothing and blocks nothing.” |
| 110–135 s | Contrast the demo with the independent results. | “On a fresh exercise the payment came first, but we missed 39 of 73 related pairs. A person still needs to check for missed links.” |

If asked about missed matches, open the possible link from **C-008** to **C-009**. Read **R-037**, verify the shared works order and merge with a reason. **Reset** restores the exercise. Leave the rest of the three minutes for questions.

### What we measured

| 40 fictional reports per set | Files returned / expected | Correct joins | Wrong joins | Missed joins |
| --- | ---: | ---: | ---: | ---: |
| Built-in demonstration, labelled by its author | 9 / 9 | 106 | 4 | 2 |
| [Independent test by CLA](https://github.com/Ash-aaz/spyhack/pull/19), labels sealed before the run | 28 / 18 | 34 | 0 | 39 |

Each row covers 780 unordered pairs. Pair precision and recall were **96.4% and 98.1%** on the demonstration and **100% and 46.6%** on the independent set. In the demo, R-028 accounts for four wrong joins and R-037 accounts for the two misses. One split and one merge fix those known mistakes.

**What to tell a judge** — “On a fresh exercise, the single report of money already sent came ahead of ten repeat messages. All 34 pairs we joined belonged together. We also missed 39 of the 73 related pairs. An analyst still has to check for separate files about the same incident.”

No multi-report event in the independent set was recovered in full. Different mailboxes, missing indicators, telephone senders and paraphrased reports fragmented the groups. The independent results belong to the original rules in `725813a`. Both [published hashes](https://github.com/Ash-aaz/spyhack/issues/9#issuecomment-7652333187) matched, and the evaluator in [#13](https://github.com/Ash-aaz/spyhack/pull/13) reproduced the output byte for byte. Keep later changes separate.

**Local checks** — 18 Response tests, lint, and the offline browser rehearsal passed at 1280×720 and 1440×900. The rehearsal includes keyboard operation, an oversized input, markup rendered as text, approval, citation checks, correction, undo and reset. The [integration record](https://github.com/Ash-aaz/spyhack/issues/8#issuecomment-7652340868) distinguishes local results from deployment checks.

### Limits and next trial

A shared provider can make two events look alike. Missing fields and different wording can separate reports of the same event. An action is self-reported. Neither it nor the sender has been independently verified. The desk keeps reports in this tab, strips paths from exported indicators and labels exercise material. It has no mailbox connection or model fees. It caps the register at 200 reports and compares pairs, so doubling the input can quadruple comparisons. Before operational use we would need approved intake, access and retention controls, and a supervised trial comparing time and missed escalations against the existing queue.

---

## How it works, so you can defend it

**"Did AI build this?"** Yes, we used AI coding agents (Claude Code and Codex) to write the code, under our direction, and they reviewed each other's work through pull requests. Say so; the guide allows it.

**"Is there AI in the product?"** No language model runs in any of the three tools. Everything the screen calls "the machine" is a small set of written rules, and that is a design choice we can defend:

- A rule can always show the exact words it matched. A model cannot always explain itself.
- It gives the same answer every time and runs with the Wi-Fi off.
- It cannot be talked into anything by text hidden in a report.
- The cost: rules miss things a model might catch, and they are tuned to English. We say this in the limits.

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
| Why no AI model? | See above: explainable, repeatable, offline, cannot be manipulated by its input. A model could draft the brief later, and the design already has a place for a "machine draft" stamp. |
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
- Deployment: **one** Vercel project, Root Directory = the repository root. The root `vercel.json` builds every desk and assembles one site. **Not set up yet.**

## Still to do before 16:00

- [ ] Registry: second finding visible at 1280 x 720; one timed run with a teammate; rehearse.
- [ ] Check: build, evaluate on the 30 reports, write the numbers here.
- [x] Build Response, reproduce the independent evaluation and record the results in section 3.
- [ ] One Vercel deployment of the whole site, then every desk opened on the demo laptop with Wi-Fi off.
- [ ] Desk switcher in every desk header, and a separate saved-session key per desk.
- [ ] One pitch script per challenge, about 2 minutes 15 seconds, each opening on its own desk, with one measured result and one limitation.
- [ ] Confirm pitch slots and submission format for a single solution with the organisers.
