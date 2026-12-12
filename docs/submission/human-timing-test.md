# Ten-minute timing test for Registry

This is the one measurement the Intelligence Evolved table asks for ("measurably faster or better") that we don't have, since nobody outside the team has been timed using Registry. It reuses the reviewer sheet in [`docs/evaluation/REVIEW.md`](../evaluation/REVIEW.md) and only its first stage, the first decision, so it fits in ten minutes. The three of us run it, one as facilitator, one as timer and one taking notes.

## Who and what

- Two or three people who haven't used Registry and haven't watched our demo, for example from another team. Give each an anonymous code (P1, P2, P3) and don't record names.
- Split them by condition, alternating, so P1 gets the plain list, P2 gets the tool and P3 gets the plain list.
- **Plain list:** on a laptop with the repo, run `npm --prefix app ci` once (it needs to be done before the slot, since it takes a while), then `node docs/evaluation/measure.mjs register-1`, which prints the 24 Northbridge records as plain text. Show only that output. If that won't run in time, open `/registry/?view=desk` and show only the inbox list of records, with the trace, the findings and the brief covered or scrolled out of view.
- **Tool:** open https://spyhack-eight.vercel.app/registry/ on the summary, reset to the built-in case.
- Keep `docs/evaluation/README.md`, the answer key and the pitch scripts out of view.

## Steps (about three minutes a person)

1. Read the "Northbridge duty handover" paragraph and the three "First decision" questions from `REVIEW.md` aloud, and hand over the screen.
2. Start the clock when the records or the summary are visible.
3. Stop the clock at the first recommendation that includes a reason. Write down what they said before giving any help.
4. Note whether they said that the reports come back to a single original article (E-001, the article with the stack of copies). "Lots of reports confirm it" counts as no.
5. Note any prompts you had to give. Don't explain the tool beyond "this is the case file".

## Results

| Code | Condition | Seconds to first recommendation with a reason | Named the single origin (yes / no) | Prompts given | Notes |
| --- | --- | ---: | --- | --- | --- |
| P1 | Plain list | | | | |
| P2 | Registry | | | | |
| P3 | Plain list | | | | |

## How to say it in the pitch

Say the raw result, the number of people and that it isn't a general claim, in one sentence, and use it in place of the limit sentence in the Intelligence Evolved pitch. Fill in the brackets with what you recorded and nothing else:

> "This afternoon we timed [number] people from outside the team, and the [number] with the plain list took [seconds] seconds and [did or didn't] name the single original, while the [number] with Registry took [seconds] seconds and [did or didn't], but that's [number] people, so it isn't a general result."

- Give each person's time rather than an average, since an average of one or two people hides the spread.
- Don't say "faster" or "better" as a general claim, and don't turn it into a percentage.
- If a judge asks, say that Registry's first screen states "22 reports, 1 source", so the tool group is partly being timed on reading that line, which is the point of the design but makes the comparison favourable to us.
- If the result goes against us, or is mixed, say that instead.
- Write the filled-in table into `docs/evaluation/README.md` under "Human review", with the date and the build, and don't change the line "No participants in this run" until you have.
