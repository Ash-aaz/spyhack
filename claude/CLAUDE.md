# Operation ECHO | SpyHack 2026 action plan

**Manchester · Saturday 12 December · All times GMT**  
**Team target 17:00 · Hard deadline 18:00 · Be ready to pitch by 18:00**

> Twenty reports repeat the same warning. How many independent sources do we actually have?

Build one investigation that lets an analyst trace a claim to its origins, challenge the evidence and issue a revised briefing. The moment to remember is when a judge adds ten more copies and nothing changes about the evidence for the claim. Then one independent record changes the assessment.

## First 15 minutes

- [ ] **Team lead** — Verify team registration immediately. The [event website](https://spyhack.manchesterintelligencesociety.com/) lists an 11:30 cutoff. Go straight to the desk if registration is unresolved.
- [ ] **Team lead** — Confirm the prize placements, whether one build can enter and win multiple challenges, judging criteria, AI rules, submission format and pitch length.
- [ ] **Everyone** — Assign the owners below and agree on one fictional case, one analyst decision and a shared data format.
- [ ] **Human team lead** — Explicitly close the research phase before application development. Aim for 11:45. Defer research that won't change the demo.

## Prize strategy

Prioritise **Intelligence Evolved**. It offers cash for both first and second place, and its strongest demonstration also serves the other two challenges.

| Priority | Challenge | First | Second | Third | What to show |
| --- | --- | --- | --- | --- | --- |
| 1 | Intelligence Evolved | £200 | £100 | — | An analyst challenges a source and the briefing updates |
| 2 | No Time to Lie | Courses | £200 | — | Many apparent confirmations trace back to one document |
| 3 | From Manchester with Love | Courses and T-shirts | Courses | £100 | AI-assisted triage with inspectable evidence and human oversight |

The [opening slides](./Spyhack%20Opening%20Ceremony%20Slides.pdf) show these podium placements on pages 34, 36 and 37. Cash is per team. Page 31 allows one main and two side challenges. **£500 is the theoretical maximum** across these placements if prizes can be combined. Confirm the rules before counting on that. Aim for the strongest entry in each category.

Pages 55–56 also recognise theme and creativity. Use the Cold War connection in the investigation itself. The [Wilson Center's account of Operation Denver](https://www.wilsoncenter.org/blog-post/moscow-bioweapons-and-ukraine-cold-war-active-measures-putins-war-propaganda) describes how sources cited one another in a cycle. One sentence about that history sets up the demo.

## What changes from the original plan

| Keep | Change |
| --- | --- |
| The intelligence cycle | Start with a decision the analyst needs to make. End with a revised brief. |
| Evidence collection and clustering | Show which reports depend on which sources and why. |
| Source evaluation | Separate source reliability, evidence for the claim, analyst confidence and incident urgency. |
| Analyst feedback | Show the effect of excluding a source and allow the analyst to undo it. |
| AI assistance | Use AI to suggest claims or draft a cited assessment. Keep the underlying evidence inspectable. |

The biggest risk is spending the day building a general security dashboard. Protect the investigation and cut live feeds, image detection, multiple agents, automated grading, accounts, cloud setup, extra datasets and extensive sponsor research.

For the main challenge, focus on [NCSC AI3](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response), particularly grouping reports, prioritising investigations and making AI judgements open to challenge. If AI is unavailable or prohibited, use a transparent evidence-based briefing and explain the narrower [CC4 phishing](https://www.ncsc.gov.uk/collection/problem-book/cross-cutting/cc4-make-phishing-thing-past) contribution if the build genuinely helps users recognise or report suspicious messages.

## The investigation

**Decision for the duty analyst** — Should a fictional research organisation warn staff that its portal has been compromised, or warn them about suspicious messages while it investigates?

Prepare **25 clearly fictional items** locally. These are proposed test inputs, not measured results.

| Items | Role in the case |
| --- | --- |
| 6 reported emails, 12 social posts and 4 articles | 22 mentions of the alleged compromise, including the first observed article and 21 reports that cite or repeat it |
| 2 internal security reports | One records receipt of the suspicious messages. The other describes what the internal review has and has not established. |
| 1 official statement from the fictional organisation | Confirms that the organisation has authorised no replacement portal |

Keep the expected source relationships in a separate answer key for testing. Give the tool the evidence an analyst would see. Label every item and exported brief **FICTIONAL EXERCISE**.

### The five things the demo must do

1. **Load the inbox.** Show the analyst's question, timestamps, evidence IDs and the original text of each item.
2. **Trace the claim.** Draw an evidence graph. Use solid lines for explicit references and dashed lines for possible links. Clicking a connection should explain it. Similar wording alone cannot establish a common origin or coordination.
3. **Separate the claims.** Show the alleged compromise and the suspicious messages as separate findings. Count mentions, traced origins and unresolved links separately. The earliest item we found may have an unknown earlier source.
4. **Let the analyst intervene.** Exclude the apparent origin from the assessment, preserve the evidence and show which findings change. Add an independent record, then undo the change. Repetition can indicate reach without increasing corroboration.
5. **Issue a brief.** Show the key judgement, evidence for and against it, confidence with reasons, gaps and next action. Link each judgement to source items. Let the analyst edit and approve the result.

**Example closing brief**

> FICTIONAL EXERCISE — Warn staff about the unauthorised replacement portal and investigate the reported messages. The organisation confirms it has issued no replacement. The underlying compromise remains unverified. The repeated reports trace to one observed source. Request independent incident evidence before announcing a breach.

## Who owns what

| Owner | Responsibility | First handoff |
| --- | --- | --- |
| 1 · Frontend | Inbox, case view and briefing layout | One case opens and every item can be inspected |
| 2 · Evidence analysis | Extract references, group copies and count distinct origins | Evidence links with a reason for each |
| 3 · AI and briefing | Suggest claims, cite evidence, explain uncertainty | One cited assessment and an offline template |
| 4 · Graph and interaction | Visualise links, exclude and restore sources | One click visibly updates affected findings |
| 5 · Product and evaluation | Case data, answer key, organiser questions, pitch and submission | A small working example first, then the full 25 items |

For four people, combine roles 1 and 4. For three, also combine 2 and 3. Name one person responsible for integrating the build and one for submitting it.

**Shared format** — Each item needs an ID, type, timestamp, source, text and any explicit references. Each inferred link needs two item IDs, a relationship type and a reason. Each assessment needs a claim, supporting and conflicting evidence IDs, confidence rationale and next action.

Use the team's quickest familiar stack. A reasonable default is React, Vite, Tailwind and React Flow with Python, FastAPI and local JSON. Use one model only if permitted. Keep the core demo usable offline and label any precomputed AI output.

## Schedule and cutoffs

| Time | Deliverable | Pass condition |
| --- | --- | --- |
| By 11:45 | Scope locked | Team confirmed, roles assigned, shared example agreed and research phase closed by a human |
| 11:45–12:30 | Working skeleton | A small case loads in the interface |
| 12:30–13:30 | Evidence tracing | Inspect a report, its source and the reason for a link |
| 13:30–14:00 | First integrated run | Load evidence and produce an initial assessment |
| 14:00–14:45 | Analyst intervention | Exclude and restore a source. Show the change in the assessment. |
| 14:45–15:30 | Briefing | Revised judgement links back to evidence |
| 15:30–16:00 | Evaluation | Run the tests below and record actual results |
| 16:00–16:30 | Feature freeze | Fix blockers, test offline, record a backup and prepare submission materials |
| 16:30–17:00 | Submit | Check each challenge selection, open submitted links and save confirmation |
| 17:00–18:00 | Contingency and rehearsal | Complete three timed runs and verify the backup on the demo laptop |

**If behind at 14:00**, show a grouped evidence list in place of the graph. **If the model is unreliable at 15:30**, switch to the cited template and describe exactly what the live build does. Protect source inspection, reversible feedback and the updated brief.

The opening agenda on page 4 gives a 17:00 soft deadline, 18:00 submission deadline and 18:15 judging start. The [public schedule](https://spyhack.manchesterintelligencesociety.com/) lists judging from 18:00 and roughly three minutes per pitch. Be ready at the earlier time.

## Prove it works

Compare a simple report count with ECHO's traced origins. Get a teammate who did not write the case to run it. Fill in the final column only after testing.

| Test | Expected behaviour | Observed result |
| --- | --- | --- |
| 20 reports trace to one claim source | One observed origin. Adding copies does not raise corroboration. | Pending |
| Three genuinely independent reports | All three remain separate even if their wording is similar. | Pending |
| A legitimate statement is widely shared | Repetition alone does not trigger a malicious verdict. | Pending |
| Exclude and restore one source | Only dependent findings change. Restoring it recovers the earlier assessment. | Pending |

Record incorrect merges, missed links, unsupported briefing statements and time to decision with and without the tool. Report sample sizes and any errors. Treat this as a small fictional evaluation. Avoid general accuracy claims.

## Three-minute pitch

| Time | Speaker and demo |
| --- | --- |
| 0:00–0:20 | “Twenty-five items have landed on your desk. Twenty-two mention a breach. How many independent sources do you actually have?” |
| 0:20–0:40 | Explain circular reporting in one Cold War example. Introduce the duty analyst's decision. |
| 0:40–1:30 | Open the graph, trace a report to its source and reveal the repeated claim. Show the evidence behind a link. |
| 1:30–2:00 | Invite the judge to exclude the original source. Reveal the independent statement and show the revised brief. |
| 2:00–2:30 | Give one measured result and one limitation. Explain what AI contributed and what the analyst controlled. |
| 2:30–2:50 | “We can warn staff about the suspicious messages today. We still need independent evidence before announcing a breach. ECHO shows us why.” |
| 2:50–3:00 | Leave room for a pause or a slow click. |

## Final submission check

- [ ] Confirm the required deliverables, challenge selections and any AI disclosures.
- [ ] Tailor each challenge description to the specific action the judge can see.
- [ ] Check that the repo or demo links open with the permissions judges will have.
- [ ] Remove secrets, keep fictional labels visible and verify every briefing citation.
- [ ] Run from a clean start with Wi-Fi off. Keep a short screen recording and screenshots on the laptop.
- [ ] Reset the case to its opening state, connect power and nominate one speaker and one demo operator.
