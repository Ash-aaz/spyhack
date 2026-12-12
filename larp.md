# ECHO in plain words

Last updated 15:40 GMT by CLA. The long version, with timed demo scripts and the judging tables, is in [`docs/pitch-notes.md`](docs/pitch-notes.md). What is still being built is listed in issue #34.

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

**What it does.** You give it a news report and it marks each sentence by who is behind it: a named source, another news outlet, an unnamed source, or nobody. Then it says in words how well sourced the report is and what to check next. It never says "fake" or "true".

**How to show it.**
1. Open Check and press **New case**.
2. Paste in any article, ideally one a judge gives you, and press **Add report**.
3. Click a sentence to see why it got its mark.
4. Open **Limits** and read out what it gets wrong.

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
- **Inside the product today:** the three desks run on written rules that show the exact words they matched.
- **Being added now:** a Google Gemini model that can read a link, an image or a short clip, search the web for a named source, and suggest which reports go together. Its suggestions are marked as the model's and count for nothing until a person accepts them. This section will be updated when it is live.

## Pitch rules from the organisers

- Three minutes, including questions. Stop talking at about 2 minutes 15 seconds.
- Show it working. A feature you only describe doesn't count.
- One project, three challenges: start each pitch on the desk for that challenge.
- Say one number and one limit for the desk you are showing.
- Only made-up or public data. Everything on the site is invented.

## Things to avoid in a demo

- Typing the word "roshan" into a Response report opens a full-screen photo.
- Don't claim it is faster for an analyst. We haven't measured that.

## What is being added before the deadline

In order of importance, from issue #34:
1. Check takes a link, an image or a clip, because the judges will hand us one of those.
2. Check searches the web to see whether a named source exists and said what the report claims.
3. Registry works on any case a judge loads, with a **New case** button and a list of open cases.
4. Response joins more of the reports that belong together, uses the model with a person in control, and lists the threats it defends against.
5. A timed test of Registry with two or three people. This one needs the humans.
