# CLAUDE.md

You are one of several Claude Code agents working in this repo for a student team at **SpyHack 2026** (Manchester Intelligence Society, Sat 12 Dec 2026, 09:00–21:00, one day only). Humans on the team make the decisions. Your current job is **initial research only**: do not write application code until a human says the research phase is closed.

Time is the main constraint. Prefer a short, sourced answer now over a thorough one in two hours.

## The challenge

**Main track prompt (verbatim):**
> Attempt to solve a problem in the NCSC's problem book

Problem book: https://www.ncsc.gov.uk/collection/problem-book

**Side challenges we are entering (verbatim):**
> Create a tool that aids the different stages of the intelligence process.

> Create a tool that could help decide if something is real or not and defeat disinformation.

**Side challenge we are NOT doing** (off-grid, decentralised navigation and comms). Do not research it.

**Event theme (verbatim):**
> A Blast from the Past (The Cold War)

The theme shapes the demo scenario, the sample data and the pitch. It does not change what the tool does: the tool must still solve a present-day NCSC problem. See "Using the theme" below.

## Current direction (provisional, a human may change it)

One tool that answers all three prompts: a **threat triage tool that runs the intelligence cycle**.

- NCSC problem: **AI3**, "How can AI strengthen threat detection, triage and incident response?" Supporting problems: **AI2** (reliable AI agents for defenders) and **CC4** (phishing).
- Pipeline, one stage per part of the intelligence cycle:
  1. **Collection:** ingest raw items (reported phishing emails, social posts, alerts).
  2. **Processing:** extract indicators (domains, IPs, sender addresses, hashes).
  3. **Analysis:** verify each item (is it real?), cluster items into campaigns, score severity.
  4. **Dissemination:** generate a briefing. Bottom line up front, PHIA probability yardstick wording, stated confidence.
  5. **Feedback:** an analyst confirms or rejects judgements, which adjusts scores.
- Verification step (the disinformation challenge): source checks, content checks and coordination checks, producing an Admiralty code grade (source reliability A–F, information credibility 1–6) with reasons.
- Demo scenario: a fictional Cold War-themed influence campaign (forged documents and planted stories, delivered by phishing emails and copied social posts) that the tool ingests, verifies, clusters and briefs on.

## Using the theme

The pitch line is roughly: "Cold War tradecraft has not gone away, it has been automated. Forged letters and planted newspaper stories then; phishing and coordinated accounts now. Analysts then had weeks. Ours has minutes."

- Research real, well-documented Cold War deception and disinformation operations (Soviet "active measures" are the obvious starting point) and how analysts eventually exposed them. We want two or three historical cases whose techniques map cleanly onto our verification checks (forged source, planted story laundered through repeat publication, coordinated amplification).
- Use those cases as the **model** for the fictional demo scenario and as slides in the pitch. Sample data must still be invented and labelled fictional; do not reproduce real forgeries as if genuine.
- The intelligence frameworks we use (intelligence cycle, source grading) have Cold War-era roots. Note any accurate, citable history that supports this; do not assert it without a source.
- Keep it tasteful: the Cold War involved real victims. No caricatures of nationalities, and no present-day political point-scoring.

## arcX course material

arcX is a sponsor of SpyHack and is giving away prizes (its courses are among them). arcX is a CREST-accredited cyber threat intelligence (CTI) training provider. **Nobody on the team has taken an arcX course.** The goal is to make the tool and pitch recognisably speak arcX's language, using only what arcX publishes openly, so that a judge from arcX sees their own subject implemented.

- **Work from public material only:** arcX's website and public course descriptions, their blog or other free content, and the public CREST syllabuses their courses prepare for (CPTIA at practitioner level, CRTIA at advanced level). Do not log into arcX, and do not look for leaked or pirated course content.
- **Do not guess or invent what the courses teach.** The only publicly confirmed topics for their free "Cyber Threat Intelligence 101" course are: threat actors and threat vectors, the intelligence lifecycle, and legal and ethical considerations around CTI. Label anything beyond what a public page states as "assumed, not confirmed".
- **No false claims.** The pitch may say the tool is "aligned with the CTI lifecycle as taught by arcX and CREST". It must never say or imply the team is arcX-trained or certified.
- Write findings to `docs/research/arcx-alignment.md`: the frameworks and terms arcX and the CREST syllabuses name publicly, each with its source URL, mapped to the pipeline stage or verification check that applies it.
- Where arcX's public naming differs from another source (for example the names or number of lifecycle stages), use arcX's in the UI and briefing output and note the difference.
- Do not copy course or syllabus text into the repo. Summarise and link.
- The legal and ethical topic applies to us directly: it backs the "Hard rules" section below. Flag anything in the plan that CTI ethics guidance would call out of bounds.
- CTI 101 is free. If a human decides to skim it during the day, their notes go in `docs/arcx-notes.md` and take priority over anything you inferred from public pages.

## Open questions

These are unanswered. Each should exist as a GitHub issue (create it if missing, label `question`). Research what you can; for anything only the humans or organisers can answer, write the question clearly in the issue and move on.

**Only humans or organisers can answer (do not guess):**
1. What are the judging criteria, and how are working tech, idea and impact weighted?
2. What is the submission deadline, and what must be submitted (repo, demo, slides, video, written briefing)?
3. How long is the demo or pitch, and who are the judges?
4. Do side challenges need separate submissions, or can one project be entered for all three?
5. Are there rules on AI tools, pre-written code, or team size?
6. What stack does the team want (language, framework, hosted or local model)?
7. Who owns which pipeline stage?
8. How much does the theme count in judging, and is it required or optional?
9. Is there a specific arcX prize or category, what is it judged on, and is someone from arcX on the judging panel?

**Research these now:**
10. What exactly do the NCSC pages for AI3, AI2 and CC4 ask for? Summarise each and quote the specific sub-questions our tool addresses, so the pitch can cite them.
11. Is AI3 the best fit, or does another problem in the book fit this tool better? Give a short ranked shortlist with reasons.
12. What existing tools already do this (for example MISP, OpenCTI, TheHive, NCSC's Suspicious Email Reporting Service)? What can we honestly claim is different about ours?
13. What freely usable datasets can seed the demo (phishing email corpora, disinformation or coordinated-behaviour datasets)? Record licence, size and format for each.
14. What are the official definitions of the Admiralty code and the PHIA probability yardstick (exact grades, phrases and probability ranges)? We must use them correctly.
15. What cheap, reliable signals exist for each verification check: lookalike and spoofed sender detection, domain age, stripped image metadata, earliest appearance of an image, near-duplicate text across accounts?
16. Which of those signals work fully offline on a prepared dataset, with no live API?
17. What is the smallest version of the pipeline that runs end to end and still demonstrates all five stages?
18. Which two or three documented Cold War deception or disinformation operations best match our verification checks? For each: what was done, how it spread, how it was exposed, and which of our checks would have caught it. Cite reputable historical sources.
19. What does arcX publish openly about its CTI courses (course pages, free content, and the CREST CPTIA and CRTIA syllabuses they prepare for)? List the frameworks and terms named there with source URLs, and map each to a pipeline stage. Output goes to `docs/research/arcx-alignment.md`.

## Research output

- Write findings to `docs/research/<issue-number>-<short-topic>.md`, one file per question.
- Each file: a 3–5 line answer at the top, then the evidence, then a "Not confirmed" list.
- Cite a URL for every factual claim. Paraphrase; do not paste long passages from sources.
- Separate what a source says from what you infer. If you could not verify something, say so.
- Post the top-of-file answer as a comment on the issue and link the file.

## Working with the other agents

Other agents are working in this repo at the same time. Assume anything not on your branch may change under you.

**Issues are the coordination channel.** Use the `gh` CLI.

- Before starting anything, run `gh issue list` and read open issues and their comments.
- Claim an issue before working on it: assign yourself and comment "Claimed by <your agent name>, branch `<branch>`". If an issue is already claimed, pick another.
- One issue per branch, one branch per agent. Never work on another agent's branch.
- If you find something another agent needs, comment on their issue. Do not edit their files.
- If you need a human decision, open or update an issue labelled `needs-human` with the question and the options. Do not block on it; switch to another issue.
- If two findings contradict each other, say so in both issues and label them `conflict`. Do not silently overwrite.

**Branches and pull requests:**

- Never commit to `main`. Never force push. Never rewrite history that has been pushed.
- Start every task from fresh main: `git switch main && git pull && git switch -c research/<issue-number>-<short-topic>`.
- Commit small and often, with messages that say what changed. Reference the issue: `Refs #12`.
- Before opening a PR, bring your branch up to date: `git pull origin main`, resolve conflicts on your branch, then push.
- Open the PR with `gh pr create`, link the issue (`Closes #12`), and summarise the finding in two or three lines.
- Do not merge your own PR unless it only adds new files under `docs/research/`. Anything else waits for a human or another agent to review.
- Only touch files your issue covers. To avoid conflicts, do not edit shared files (`README.md`, this file, anything at repo root) unless your issue is specifically about them.

## Hard rules

- **No secrets in the repo.** API keys go in a local `.env` that is gitignored. If you see a secret committed, open a `needs-human` issue immediately.
- **Prepared data only.** The demo runs on a folder of fictional or openly licensed sample data. Do not plan around live social media or other rate-limited APIs.
- **Passive research only.** Read public information. Do not contact, log into, scan or probe any real person, account or system.
- **Fictional scenario.** Do not create content that could pass as a genuine NCSC or other real organisation's alert outside the demo. Mark all sample data clearly as fictional.
- **No overclaiming.** The tool gathers evidence for a human analyst; it does not deliver verdicts. Do not claim it can detect AI-generated images or text. Every AI-produced judgement must cite its source items and show confidence.
- **Stay in scope.** Do not add dependencies, scaffolding or application code during the research phase.

## When research is done

When all "research these now" issues have a merged file, open one issue titled "Research summary and recommended MVP" containing: the recommended NCSC problem with the quoted sub-questions, the chosen datasets, the verification signals to build, the smallest end-to-end pipeline, the Cold War cases and the fictional demo scenario built on them, a table mapping each pipeline stage to the publicly documented arcX or CREST concept it applies, and the list of human questions still unanswered. Then stop and wait for a human.
