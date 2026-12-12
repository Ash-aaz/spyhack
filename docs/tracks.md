# ECHO at SpyHack 2026

Our **Solutions Track** plan for 12 December is one project, one main challenge and two side challenges. Each pitch starts at the desk that answers that challenge.

| Challenge | Desk and lead | First place | Second place | Third place |
| --- | --- | --- | --- | --- |
| **Intelligence Evolved** · side | [Registry](https://spyhack-liart.vercel.app/registry/) · Roshan | **£200** | **£100** | — |
| **No Time to Lie** · side | [Check](https://spyhack-liart.vercel.app/check/) · Ash | 5 Anatomy of Disinformation courses | **£200** | — |
| **From Manchester with Love** · main | [Response](https://spyhack-liart.vercel.app/response/) · Oliver | 5 CTI Practitioner courses and SpyHack T-shirts | 5 Anatomy of Disinformation courses | **£100** |

Cash amounts are per team. The guide says the top five teams in the main challenge win prizes. The slides show only the first three places. We haven’t confirmed whether one team can collect prizes across challenges.

**Our strongest cash opportunity is Intelligence Evolved.** Both top places pay cash, and Registry already demonstrates the highest-ranked criterion, a working demo. The clearest way to improve the pitch is to measure whether people make a better decision with Registry.

## Two-minute showcase

Use one row per pitch. Preload its exercise and the corresponding desk in separate tabs. Keep the demo on fictional records. Save extra inputs, corrections and model requests for questions if time is short.

| Challenge | 0:00–0:12 · lead | 0:12–0:57 · live decision | 0:57–1:23 · architecture | 1:23–1:50 · result |
| --- | --- | --- | --- | --- |
| Intelligence Evolved | Roshan asks whether to warn staff. | [Add 10 copies, then add E-025](https://spyhack-liart.vercel.app/registry/?demo=1). | Ash explains local reference tracing, optional Gemini quotations and approval. | Oliver shows why all six paragraphs held until a new statement arrived. |
| No Time to Lie | Ash asks whether to repeat the headline. | [Select ANON, then trace all five reports](https://spyhack-liart.vercel.app/check/?demo=1). | Oliver explains sentence rules, media review and corrections. | Roshan explains the false alarms and why an editor checks names. |
| From Manchester with Love | Oliver asks which file needs help first. | [Review C-002 and choose R-026](https://spyhack-liart.vercel.app/response/?demo=1). | Roshan explains local grouping by sender, site and wording, optional Gemini review and local approval. | Ash gives the second blind result and explains why related files can remain separate. |

Stop at two minutes even if a judge offers another example. The rest of the three-minute slot is for questions.

## Intelligence Evolved · Registry

> Twenty-two reports mention a break-in. How many independent sources can we trace?

The duty analyst must decide what to tell Northbridge staff. Start with **one traced origin and one unresolved link**. Let a judge press **Add 10 copies**. The brief holds. Then use **Add record** to file the prepared Northbridge statement and follow its citation in **Brief**. Staff can now be warned about unauthorised replacement messages. The alleged breach remains unverified.

Judges look first for a reliable demo, then a clear handover between stages of the intelligence process. Show how analysis feeds a cited brief and how new evidence prompts review. For analytical value, use the [reviewer sheet](evaluation/REVIEW.md) to compare time and correct decisions on matched fictional cases with and without the trace. Report the sample size and mistakes. We have no measured speed claim yet.

## No Time to Lie · Check

> Before you repeat this story, can you show who actually said it?

Lead with the detection method. Give the judge a chance to supply an example. Open a marked sentence, show its attribution and trace repeated reports back to their source. Let the judge challenge one mark and see the recommendation change.

The [rules-only evaluation](pitch-notes.md#2-echo-check-for-no-time-to-lie) matched 16 of 30 labels. All eight fabricated stories with invented named sources passed. Explain that limitation when showing the separate web check. The rules score says nothing about the model’s accuracy.

## From Manchester with Love · Response

> Which needs attention first, twelve training reports or two payroll reports?

We tackle the triage part of [NCSC problem AI3](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response). Show **Review first** beside **Most reported**, open R-026 to explain the payroll priority, then let the analyst correct a grouping and review a warning.

Technical execution comes first. In the [second blind test](evaluation/response-2/README.md), Response put the urgent report first and made no false joins across 35 joined pairs. It missed 36 of 71 pairs that belonged together. Show how a person can catch a miss.

## The Cold War theme and the pitch

**Blast from the Past** gives us a question that works across all three desks. When one story travels through many hands, who actually witnessed it? Repeated reports can increase the reach of a claim without making it more credible.

**Live question for Registry.** Choose **Show the evidence** or [open the full workspace](https://spyhack-liart.vercel.app/registry/?view=desk). Select **Ask the analyst** in the bottom right, then “Is the portal breach confirmed?” Only **Ask Gemini** shares the question and eligible case material with Google. Check the answer against the cited record. If Gemini is unavailable, use the labelled local case notes. Keep the ten-copy test as the main demonstration.

**If a judge offers a new detail**, type it into the chat and choose **File locally**. Supply a fictional source, check the original wording and choose **File unverified**. Open the new record to review it. Filing a report alone cannot establish the breach. For another story, open **Open cases** and start **Linden Crossing, 1962**. Check the border closure rumour against the signal log and the customs desk report.

Allow **three minutes including questions**. Aim to finish the pitch and live demonstration in **1 minute 50 seconds**, with a hard stop at two minutes. Use fictional or public material and no real personal data. The guide lists **Most creative** and **Best presentation** as special awards shortlisted from challenge scores. Theme fit contributes to creativity. No cash amount is specified for either in the guide.

## Sources

- [Opening slides](Spyhack%20Opening%20Ceremony%20Slides.pdf) · pages 30–31 for theme and entry limits, 34, 36 and 37 for prizes.
- [Participant guide](SpyHack%202026%20Participant%20Guide%20%281%29.pdf) · pages 1–3 for rules and scoring, page 6 for awards and tie-breaks. The first criterion breaks a tie.
- [Team pitch notes](pitch-notes.md) · planned entries, leads, organiser guidance and timed scripts.
