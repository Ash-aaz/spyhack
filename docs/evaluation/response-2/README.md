# Second blind evaluation of ECHO Response at `c16186f`

This is the CLA evaluation sub-agent's second run. It uses the same method and the same scoring script as the first run in [`../triage/`](../triage/README.md).

- **What was tested:** `response/` at `c16186f`, run with `npm run --silent evaluate < input.json`.
- **Output shape:** the output keeps the old shape, `accepted`, `rejected` and `groups[]` with `ids`, `level`, `decisive` and `reason`. It has no "possible link" field, so the possible-links measures do not apply.
- **Sealed before the run:** `answers2.json` sha256 `a8572e7ef4d0f105fe0d063613eb71238d3181fba0730318123ff0bfe86985e3` and `heldout2.json` sha256 `e0b302bdb40f55afc0a6c13d8e5dd461613aa5906f9fb0879096ab3f58b863d5`, posted in [issue #9, comment 7655260016](https://github.com/Ash-aaz/spyhack/issues/9#issuecomment-7655260016). Both files are unchanged.
- **Blindness:**
  - Before the sealed run, I ran only the one-line example on this commit.
  - I did not open `response/src/*`, the tests or the evaluate script, either before or after the run.
  - I had seen the *old* `triage/src/rules.ts` after the first evaluation. I wrote this set to include the kinds of variation that broke the old rules, as the coordinator asked.
  - I did not look at how the rules changed. Any statement below about what changed is inferred from the outputs.

## The new set (`heldout2.json`, made by `build-set2.mjs`)

40 synthetic reports about an invented library consortium (`hplc.example`), with ids scattered over 5–955.

| Part | Reports | Variation built in |
|---|---|---|
| A. Account suspension | 5 | sender in upper and mixed case, `account@` vs `accounts@`, one empty sender, `https://` and `?u=` on the link |
| B. Overdue-fine SMS | 4 | phone number as sender, written three ways, one empty destination |
| C. Benefits survey | 4 | `benefits@`, `benefit@`, `Benefits.Team@` on one host, one empty destination |
| D. Conference order | 3 | upper-case sender, one empty sender |
| E. E-book flood, impact unknown | 10 | 7 from `promo@`, 1 from `Promo@`, 2 from `offers@` |
| F. MFA code read to a fake IT caller, `impact: shared` | 1 | **expected first** |
| Template traps | voicemail 2+1, tax refund 1+1+1, e-signature 1+1 | identical wording across campaigns, so each set must not merge |
| Unrelated singletons | 5 | 3 genuine internal notices, 2 with empty sender and destination |

## Results

The script is `../triage/score.mjs`. It produced `score2.json`, `score-oldset-not-blind.json` and the `*wrong-pairs.txt` files.

| | Old set, first run at `725813a` (blind) | Old set at `c16186f` (**NOT blind**: the developer saw these misses) | **New set at `c16186f` (blind)** |
|---|---|---|---|
| Groups returned / expected | 28 / 18 | 26 / 18 | **27 / 18** |
| False merges | 0 / 34 | 0 / 38 | **0 / 35** |
| Missed merges | 39 / 73 | 35 / 73 | **36 / 71** |
| Multi-report campaigns recovered whole | 0 / 6 | 1 / 6 (parcel pair) | **1 / 6** (voicemail pair) |
| Top group correct | yes `[697]` | yes `[697]` | **yes `[782]`** Immediate, "Shared sensitive details" |
| 5 shuffles, ids kept | identical | not re-run | **identical** (stdout byte-identical, `invariance2.txt`) |

- **New set, first three groups:** `[782]` Immediate, then `[98,473,543]` Priority ("Opened the link or file"), then `[526,742]` Priority ("Mentions payment").

**What changed, inferred from outputs only:**
- Sender case no longer splits a pair: 19 joined the payroll group in the old set, and 473 and 543 joined 98 in the new set.
- An identically written phone number now counts when the host also matches: old 158+549, new 486+197.
- The tool is still precise: it made no false merge on either set, and every template trap held.
- It still misses about half of the same-campaign pairs.

## Every miss on the new blind set (36 pairs)

- **A. Account suspension → `[98,473,543]`, `[494]`, `[955]`: 7 pairs.**
  - 494 has an empty sender (chat paste), so only the host matches. Pairs: 98-494, 473-494, 494-543, 494-955.
  - 955 is `account@` (singular), with a `?u=` link. Pairs: 98-955, 473-955, 543-955.
- **B. Fine SMS → `[197,486]`, `[631]`, `[906]`: 5 pairs.**
  - 631 is `+447700900321` with no spaces and has no destination. Pairs: 197-631, 486-631, 631-906.
  - 906 is `07700 900321`, the national format. Pairs: 197-906, 486-906.
- **C. Benefits survey → `[781]`, `[764]`, `[943]`, `[265]`: 6 pairs. None of them joined.**
  - 265 has the same sender as 781 but no destination.
  - 764 is `benefit@` and 943 is `Benefits.Team@`.
  - Pairs: 265-764, 265-781, 265-943, 764-781, 764-943, 781-943.
- **D. Conference order → `[526,742]`, `[477]`: 2 pairs.** 477 has an empty sender (chat paste). Pairs: 477-526, 477-742.
- **E. E-book flood → 8 reports plus `[148,359]`: 16 pairs.**
  - The two `offers@` reports split from the `promo@` ones on the same host.
  - Pairs: 23-148, 23-359, 63-148, 63-359, 148-174, 148-303, 148-412, 148-516, 148-604, 148-777, 174-359, 303-359, 359-412, 359-516, 359-604, 359-777.

On the old set at `c16186f` (not blind), the 35 remaining missed pairs are the first run's misses minus the six pairs involving 19 and the parcel pair 158-549. They are:
- 256 (empty sender) and 733 (`payroll-team@`), each split from the payroll group;
- 142 and 875 in the mailbox-quota campaign;
- all three gift-card texts (same phone number but no destination);
- 205 (`ar@`);
- the two `winners@` hamper reports.

## Ranking notes (not scored)

- On the new set, Priority groups are the ones where someone opened the message, or where it mentions "payment".
- The rest of a campaign that the tool split off stays at Routine. Examples are 494 and 955, which belong with the Priority group `[98,473,543]`.

## What was NOT tested

- No human analyst reviewed the grouping or ranking.
- No real mail data: one author (me, an AI agent) wrote both sets.
- No odd-input suite and no renumbering this time.
- No shuffles on the old set at `c16186f`.
- Only the command-line tool, not the browser app.
- There are no possible-link suggestions in the CLI output. If the web app shows them, they were not evaluated.
- The sets are small (71 and 73 same-campaign pairs), so the percentages are rough.

## Files

- `heldout2.json`, `answers2.json`, `build-set2.mjs`: the sealed new set.
- `output2.json`: raw output on the new set.
- `score2.json`, `score2-wrong-pairs.txt`: scoring of the new set.
- `invariance2.txt`: the five shuffle runs.
- `output-oldset-not-blind.json`, `score-oldset-not-blind.json`, `score-oldset-wrong-pairs.txt`: the old set re-run at `c16186f`, not blind.
