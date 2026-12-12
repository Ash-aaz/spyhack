# ECHO in plain words

Last updated 17:00 GMT by CLA. A shot list for a 30-second intro film is in [`docs/intro-video.md`](docs/intro-video.md). The timed pitch scripts are in [`docs/pitch-notes.md`](docs/pitch-notes.md). The full test is in [`test/COMPLETE-TEST.md`](test/COMPLETE-TEST.md) and the test documents are in [`test/`](test/). What is still open is in issue #34.

**Live site: https://spyhack-liart.vercel.app/**

## What ECHO is

When lots of reports say the same thing, people count them as lots of confirmations. Often most of them are copies of one original report. ECHO is a website that shows how many real sources are behind a set of reports. It has three pages, called desks, and each one answers one of our three challenges. It suggests, and a person decides and can undo it.

The name comes from a Cold War case, Operation Denver, where a planted story was printed in one newspaper and then repeated by others as if it had been confirmed.

---

## Registry (challenge: Intelligence Evolved)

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

**One number.** 22 reports turn out to be 1 source.
**One limit.** Nobody outside the team has been timed using it.

---

## Check (challenge: No Time to Lie)

**What it does.** You give it a news report as pasted text, a link, an image, a short clip or a PDF. It marks each sentence by who is behind it: a named source, another news outlet, an unnamed source, or nobody. Then it tells you in one line whether to repeat the story, hold it or rebut it, and what to check next. It can also look up the named sources in news headlines and Wikipedia.

**Why.** A press officer has minutes to decide whether to repeat a story. Disinformation usually looks well supported because it sounds confident, and the quickest honest test is to ask who is actually named as standing behind each claim.

**Advantages.**
- It never says "fake" or "true". It shows its reasons so the person can judge.
- It works on whatever a judge hands over, including a link, a screenshot or a PDF.
- The text of a link or a PDF is read by our own server, so it is the document's real text and not a model's summary.
- A named source that can't be found anywhere is flagged, which is how an invented expert gets caught.
- It says what it gets wrong, with numbers, on its own Limits page.

**Live dry run (2 minutes).** Check now opens on one box with three steps across the top: Add, Read, Decide.
1. **Add.** Paste the text of `test/check/01-named-sources.txt` and press **Read it**.
2. **Read.** The answer is at the top: "Hold this one", then why, then "3 claims: 1 with a named first-hand source". Click a sentence to see why it got its mark.
3. Press **Check named sources on the web**. The estates manager is invented, so she should come back as not found.
4. **Decide.** The decision, what to check next, and the sheet you can print.
5. Go back to **Add**, choose **File**, and add `test/check/fictional-post.png` or `test/check/college-car-park-notice.pdf`. For a link, choose **Link** and paste one.
6. Ask the judge for a link or an article and run it the same way.
7. **More** (top right) has Limits, Trace, the log and the case list. Open **Limits** and read out the numbers.

**One number.** On 30 test reports the rules handled 16 correctly, and 14 of the 16 ordinary ones.
**One limit.** A fake that invents a named expert passes the rules. All 8 of those in our test did. The web check is there to catch them, and it has not been measured yet.

---

## Response (challenge: From Manchester with Love, the main one)

**What it does.** Staff report suspicious messages to a security desk. Many reports are about the same message. Response groups the reports that belong together, says which group to deal with first and why, and drafts a warning to staff. The person can split or join groups, and can ask an AI model for a second opinion that they are free to reject.

**Why.** This is the NCSC problem AI3: how AI can make triage faster and more consistent while people can still understand, challenge and act on what it suggests. A desk that sorts by the biggest pile deals with the wrong thing first.

**Advantages.**
- Urgency comes from what happened (someone typed in their bank details), not from how many reports there are.
- In two tests on reports it had never seen, it did not once join two different campaigns by mistake.
- Every grouping can be corrected by a person, with a reason, and undone.
- It never sends, blocks or opens anything. Report text is treated as text.
- It lists the threats against itself and what it does and doesn't defend.

**Live dry run (2 minutes).** Response opens on Add, with Read and Decide beside it.
1. **Add.** Press **Try the example**.
2. **Read.** The screen says "Deal with this first" and names the payroll report where someone shared sensitive details.
3. Press **Show the evidence**. Compare **Review first** (2 reports) with **Most reported** (12 reports), open **R-026**, then split one report out of a group, give a reason, and undo it.
4. **Decide**, or **Review warning**, shows the message staff would get. Nothing is sent.
5. Go back to **Add**, choose `test/response/tidewater-reports.json` (or the PDF) and open it. You should see 12 reports in 6 groups, with the bank-details report first.
6. **More** has the AI review, the threats and defences, the log and the case list.

**One number.** 0 wrong merges out of 35 in a blind test.
**One limit.** In the same test it missed about half the reports that belonged together (36 of 71 pairs).

---

## Where AI is used

- **To build it:** AI coding agents wrote the code, directed by the team, and reviewed each other's work.
- **Rules first:** every desk runs on written rules that show the words they matched.
- **A Google Gemini model, only when someone presses a button:** it reads an image or a clip in Check, judges whether named sources appear in news headlines and Wikipedia, and suggests claims and links in Registry and Response. Its answers are marked as the model's and count for nothing until a person accepts them.
- **Why it is kept on a short lead:** when we let it open a link by itself, it returned article text it had made up. So links and PDFs are read by our own server, and anything the model quotes is checked against the original.
- The model key is on a free plan, so a call can fail. The desk then says so and uses its rules.

## Pitch rules from the organisers

- Three minutes, including questions. Stop talking at about 2 minutes 15 seconds.
- Show it working. A feature you only describe doesn't count.
- One project, three challenges: start each pitch on the desk for that challenge.
- Say one number and one limit.
- Only made-up or public data.

## Things to avoid in a demo

- Typing "roshan" into a Response report opens a photo and a video player.
- Don't say it is faster for an analyst. We haven't measured that.
- Don't load a file with real personal details.

## What is still open

1. A timed test with two or three people who haven't seen it. Only the humans can do this.
2. PDF upload in Registry (COD-A is adding it). Check and Response already take PDFs, and all three desks now open on the simpler Add, Read, Decide layout.
3. Check has not been re-measured with the model, and clips have only been tried with stand-in data.
