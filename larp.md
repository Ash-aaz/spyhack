# ECHO in plain words

Last updated 16:05 GMT by CLA. The long version, with timed demo scripts and the judging tables, is in [`docs/pitch-notes.md`](docs/pitch-notes.md). What is still being built is listed in issue #34.

**Live site: https://spyhack-liart.vercel.app/**

## What ECHO is

When lots of reports say the same thing, people count them as lots of confirmations. Often most of them are copies of one original report. ECHO is a website that shows how many real sources are behind a set of reports. It has three pages, which we call desks, and each desk answers one of our three challenges. It suggests things, and a person makes every decision and can undo it.

The name comes from a Cold War case, Operation Denver, where a planted story was printed in one newspaper and then repeated by others as if it had been confirmed.

## The three desks

### Registry (challenge: Intelligence Evolved)

**What it does.** It takes a pile of reports about one claim and works out which report copied which. It then writes a short brief that says what we can and can't tell staff, with the evidence listed.

**The example on the site.** A made-up institute called Northbridge. 22 reports say its staff portal was compromised. Registry shows that 20 of them lead back to one article with no source, and one is unclear. So there is one source, not 22.

**How to show it.**
1. Open Registry. Point at the first article sitting on a stack of 20 copies.
2. Press **Add 10 copies**. The count of reports goes up to 32. The number of sources stays at 1 and the advice doesn't change.
3. Press **Add record**. This adds one official statement. Now the advice changes.
4. Open **Brief** to show the written advice with its evidence.

**One number.** 22 reports turn out to be 1 source.
**One limit.** Nobody outside the team has been timed using it yet.

### Check (challenge: No Time to Lie)

**What it does.** You give it a news report as text, a link, an image or a short clip, and it marks each sentence by who is behind it: a named source, another news outlet, an unnamed source, or nobody. Then it says in words how well sourced the report is and what to check next. It never says "fake" or "true".

**How to show it.**
1. Open Check and press **New case**.
2. Give it what the judge hands you: paste the text, or paste a link and press **Read the link**, or add an image or short clip with **Read the image or clip**.
3. Click a sentence to see why it got its mark.
4. Press **Check named sources on the web**. Each named source comes back as found, found but not saying this, or not found, with links.
5. Read the last line of the standing: repeat with attribution, hold, or rebut.
6. Open **Limits** and read out what it gets wrong.

**One number.** On 30 test reports it handled 16 correctly. It got 14 of the 16 ordinary ones right.
**One limit.** A fake that invents a named expert gets through. All 8 of those in our test passed.

### Response (challenge: From Manchester with Love, the main one)

**What it does.** Staff report suspicious messages to a security desk. Many of those reports are about the same message. Response groups the reports that belong together and says which group to deal with first, with the reason. The person can split or join groups and write a warning to staff.

**The example on the site.** 40 made-up reports. The biggest group is 12 reports about a training notice. The most urgent group is only 2 reports, because one person says they already gave away sensitive details.

**How to show it.**
1. Open Response. Compare **Review first** (2 reports) with **Most reported** (12 reports).
2. Open report **R-026** to see why it is urgent.
3. Split one report out of a group to show a person correcting the tool.
4. Open **Review warning** to show the message staff would get.

**One number.** In a test on reports we had not seen before, it never joined two different campaigns by mistake.
**One limit.** In the same test it missed about half the reports that belonged together (39 of 73 pairs).

## Where AI is used

- **To build it:** AI coding agents wrote the code, directed by the team. They reviewed each other's work.
- **Rules first:** every desk runs on written rules that show the exact words they matched.
- **A Google Gemini model, live in Check since 15:46:** it reads an image or a short clip into text, and it judges whether a report's named sources show up in news headlines and Wikipedia. Its answers are marked as the model's, in violet, and a person decides what to do with them. A link is read by our own server, not by the model, so the text is the page's own.
- **Why the model is kept on a short lead:** when we first let it open a link itself, it returned article text it had made up. So it is only allowed to judge material we fetched ourselves, and anything it quotes is checked against the original.
- **Response and Registry:** being connected to the same model now. This line will be updated when each is live.
- The model key is on a free plan, so the model is only called when someone presses a button.

## Pitch rules from the organisers

- Three minutes, including questions. Stop talking at about 2 minutes 15 seconds.
- Show it working. A feature you only describe doesn't count.
- One project, three challenges: start each pitch on the desk for that challenge.
- Say one number and one limit for the desk you are showing.
- Only made-up or public data. Everything on the site is invented.

## Things to avoid in a demo

- Typing the word "roshan" into a Response report opens a full-screen photo.
- Don't claim it is faster for an analyst. We haven't measured that.

## What is on the live site at 16:00

All of this is deployed at https://spyhack-liart.vercel.app/ (commit `c3b4b64`):
- **Cover page** with a guided demo and a tutorial link for each desk.
- **Any case, on every desk:** a **New case** button and an **Open cases** list. In Registry you name the case, state the decision, paste or import the reports (JSON or CSV), and can tick **Ask Gemini for suggestions**.
- **Check** takes pasted text, a link, an image or a clip, checks named sources against news headlines and Wikipedia, and ends with repeat, hold or rebut.
- **Response** compares sender names more carefully, shows weak links for a person to accept or reject, has an **AI review** tab with an **Ask Gemini** button, and a **Threats and defences** panel.

How the main challenge maps to the NCSC problem (AI3, "How can AI strengthen threat detection, triage and incident response?"): the problem asks for AI that makes triage faster and more consistent while people can still understand, challenge and act on what it suggests. Response covers its "detection and triage" part (group related activity, say what to look at first, explain why). Registry's brief covers its "incident response support" part (summarise the evidence without hiding the uncertainty or taking the decision away from a person).

## What is still open

1. **A timed test with people.** Nobody outside the team has used any desk. The guide asks for "measurably faster or better", so this needs two or three people and fifteen minutes.
2. **Check has not been re-measured with the model.** The 16 of 30 figure is for the rules alone. Clips have only been tested with stand-in data, and one real image.
3. **Response needs a fresh blind test** now that its matching rules have changed. The 39 of 73 figure is from before the change.
4. **Registry's Gemini suggestions on a case we did not write** have not been tried by me on the live site.
5. The model key is on a free plan. The bigger models time out, so the site uses the small fast ones, and a call can still fail. Each desk falls back to its rules and says so.
