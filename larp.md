# ECHO in plain words

Last updated 17:53 GMT by CLA. A shot list for a 30-second intro film is in [`docs/intro-video.md`](docs/intro-video.md). The timed pitch scripts for each challenge are in [`docs/submission/`](docs/submission/). The full test is in [`test/COMPLETE-TEST.md`](test/COMPLETE-TEST.md) and the test documents are in [`test/`](test/). What is still open is in issue #34.

> **Site address changed at 17:50.** The site is now at https://spyhack-eight.vercel.app/ (deployed from a teammate's Vercel account, because the first account hit its daily deployment limit). The old address still shows an older version. On the new address the Gemini features (screenshot import, Ask Gemini, Ask the analyst) are off until `GEMINI_API_KEY` is added to that Vercel project; everything else, including PDF import, works.

**Live site: https://spyhack-eight.vercel.app/** (Registry is at `/registry/`)

Check and Response were built and then left out of the submission at 17:30, and their code is still in the repo but isn't built or served.

## What ECHO is

When lots of reports say the same thing, people count them as lots of confirmations, but often most of them are copies of one original report. ECHO is a website with one desk, Registry, which shows how many real sources are behind a set of reports, and we enter it in all three of our challenges. It suggests, and a person decides and can undo it.

The name comes from a Cold War case, Operation Denver, where a planted story was printed in one newspaper and then repeated by others as if it had been confirmed.

---

## Registry (entered in all three challenges)

**What it does.** You give it a set of reports about one claim. It works out which report copied which, counts how many real sources there are, and writes a short brief with the evidence listed.

**Why.** An analyst who counts 22 reports as 22 confirmations will be more certain than the evidence allows. That is how a planted or mistaken story gets believed. Registry makes the copying visible before a decision is taken.

**Advantages.**
- It gives the number that matters (sources), not the number that looks impressive (reports).
- Every link shows the exact words it is based on, so the analyst can check it.
- Nothing is deleted. A record can be left out of the assessment and put back, and every action is in a log.
- It keeps four things apart that are usually blurred into one score: how reliable a source is, how much evidence there is, how confident the analyst is, and how urgent the case is.
- It works on any case you load, not only the example.

**Live dry run (2 minutes).** Registry opens on a short summary with three steps across the top: Add, Read, Decide.
1. **Read.** The first screen says "22 reports, 1 source" and why. Say that line out loud.
2. Press **Show the evidence**. This opens the full desk with the article sitting on a stack of 20 copies.
3. Press **Add 10 copies**. Reports go to 32. Sources stay at 1. The advice doesn't change.
4. Press **Add record**. One official statement arrives and the advice changes.
5. Press **Summary**, then **Decide**, then **Open the brief** to show the written advice with its evidence.
6. Go to **Add**, press **New case**, upload `test/registry/marlow-footbridge.json` and open it. You should see 8 reports and 1 source for the first claim. This shows it isn't tied to one example.


---

## How Registry answers each challenge

### Intelligence Evolved

Registry works at the analysis stage, for a duty analyst who has to brief an incident lead on a claim that lots of reports repeat, and its brief is what the next stage (dissemination) receives.

**One number.** 22 reports turn out to be 1 source.
**One limit.** Nobody outside the team has been timed using it, so we don't claim it makes an analyst faster.

### No Time to Lie

Registry's answer to disinformation is that a claim repeated by many reports is often one source, and it shows where a story started and which reports are copies. If a judge gives us one article on its own, it shows one report and nothing to trace, so we say that and then open `test/registry/marlow-footbridge.json`, which shows 8 reports and 1 source for the first claim.

**One number.** On the built-in case the engine found 22 of 22 expected reference links against an answer key the app never reads.
**One limit.** There's no accuracy figure on real and fake examples, and Registry doesn't read images or clips or rate a single article's truth.

### From Manchester with Love (NCSC problem AI3)

Registry answers the strand of AI3 about grouping related activity and combining incomplete evidence from several sources, since it groups reports about a possible incident back to their origin, keeps the AI's suggestions separate and open to challenge, and writes a cited brief that states its uncertainty. It is not alert triage or supply-chain monitoring.

**One number.** Ten more copies give 32 reports and still 1 source, with the brief unchanged.
**One limit.** Cost and scale haven't been measured.

---

## Where AI is used

- **To build it:** AI coding agents wrote the code, directed by the team, and reviewed each other's work.
- **Rules first:** written rules find the links (a report gives another's address, is marked as a repost, names the outlet that published another, or shares a sender), and each link shows the words it rests on. Similar wording alone is shown as a possible link and never merged.
- **A Google Gemini model, only when someone presses a button:** **Ask Gemini** suggests claims and links and **Ask the analyst** answers questions about the case. Its suggestions quote the records and count for nothing until the analyst accepts them.
- **Why it is kept on a short lead:** when we let it open a link by itself, it returned article text it had made up. So links and PDFs are read by our own server, and anything the model quotes is checked against the records.
- The model key is on a free plan, so a call can fail. The rules still run.

## Pitch rules from the organisers

- Three minutes, including questions. Stop talking at about 2 minutes 15 seconds.
- Show it working. A feature you only describe doesn't count.
- One project in three challenges, so each pitch presents Registry for that challenge, using the script in `docs/submission/`.
- Say one number and one limit.
- Only made-up or public data.

## Things to avoid in a demo

- Don't say it is faster for an analyst. We haven't measured that.
- Don't say it can tell whether an article is fake, or that it reads images or clips. It doesn't.
- Don't open `/check/` or `/response/`. They aren't served any more.
- Don't load a file with real personal details.

## What is still open

1. A timed test with two or three people who haven't seen it. Only the humans can do this, and nobody outside the team has used Registry yet.
2. No accuracy figure on real and fake news examples, which No Time to Lie asks for.
3. Nothing measured on cost or scale, which From Manchester with Love asks for.
4. Some Registry steps in `test/COMPLETE-TEST.md` haven't been seen working on the live site, including uploading a broken file.
