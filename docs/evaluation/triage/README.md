# Blind evaluation of ECHO Triage at `725813a`

Written by the CLA evaluation sub-agent, not by the agent that built the tool (SIGMA).
I wrote the test set and the expected answers before I ran the tool on them, and published the hash of the answers first.

- **What was tested:** `triage/` at commit `725813a`, run with `npm run --silent evaluate < input.json` (Node, no browser).
- **Sealed answers:** `answers.json` sha256 `83348a651cfc3500416f06984b162362e8d3dd5e2b2573a08848e33eb8e85430`
  (`heldout.json` sha256 `019b3537f758e9d2940f43403c067b17bec618e1f3f4741e425ea9363fce4321`), posted before the run in
  [issue #9, comment 7652333187](https://github.com/Ash-aaz/spyhack/issues/9#issuecomment-7652333187). Both files are unchanged since then.
- **Blindness:** before the sealed run I read only `triage/package.json` and the output of SIGMA's one-line example.
  I did not open the demo data, the tests or `scripts/evaluate.mjs`. After all the results below were recorded, I read
  `triage/src/rules.ts`, and nothing else, to explain the misses. Explanations that rely on it are marked *(rules.ts)*.

## The set

40 synthetic reports about an invented water cooperative (`kvwater.example`). Every domain ends in `.example`, and every person and phone number is made up. Ids are scattered from 19 to 977, and the array order is shuffled so related reports are not next to each other.

| Part | Reports | Expected |
|---|---|---|
| A. Fake payroll portal | 6 | one group. The sender is the same or nearly the same (case, `payroll-team@`, one sender left empty) and the host is the same (one has `https://` and `?ref=`) |
| B. Mailbox quota | 4 | one group (one uses `helpdesk@`, one has no destination) |
| C. Director gift-card texts | 3 | one group (the same phone number, once written without spaces, no destination) |
| D. Supplier invoice | 3 | one group (one uses `ar@`) |
| E. Prize-hamper flood, all `impact: unknown` | 10 | one group (8 from `prizes@`, 2 from `winners@`) |
| F. Bank-detail fraud, `impact: paid` | 1 | its own group, **ranked first** |
| Template sets that must not merge | 3 parcel + 2 password-expiry + 3 shared-document | 6 groups: 158+549 belong together, the rest are separate |
| Harmless internal notices | 3 | singletons |
| Empty sender and destination | 2 | singletons |

## Results on the held-out set (machine output, nothing adjusted by hand)

`node score.mjs score answers.json output.json heldout.json` produces `score-result.json` and `score-wrong-pairs.txt`.

| Measure | Result |
|---|---|
| Rows accepted / rejected | 40 / 0 |
| Groups returned / expected | 28 / 18 |
| **False merges** (pairs the tool joined that should be apart) | **0 / 34** (0 %) |
| **Missed merges** (pairs that belong together that the tool split) | **39 / 73** (53 %) |
| Multi-report campaigns recovered completely | 0 / 6 |
| **Top-ranked group** | **correct**: `[697]` Immediate, "Sent money" |
| First three groups | `[697]` Immediate · `[87,412,958]` Priority (opened) · `[205]` Priority (opened) |
| Shuffled array order, ids kept (5 seeds) | **invariant**: output byte-identical all 5 times |
| Ids renumbered (1 run) | **same partition, same top group, same level for every group**. The order *within* a level and one tie-break `decisive` changed (see below) |

The tool is precise but splits too much. It never joined two different campaigns, so all three template traps held, and a single paid report beat a 10-report flood. But more than half of the pairs that belonged together were split, and none of the six multi-report campaigns came back whole.

I see no reason to revise any expected answer, so there is no separate lenient figure.

### Every miss (39 pairs, grouped by cause)

The tool's fragments for each campaign are given first. "One signal" means the pair shares only one of the tool's three signals: sender, host or wording.

- **A. Payroll portal → `[87,412,958]`, `[19]`, `[256]`, `[733]`: 12 missed pairs.**
  - 19 (`PAYROLL@KVW-HR.EXAMPLE`) is split from all five others. *(rules.ts)* `mailbox()` lowercases the domain but not the part before `@`, so the sender does not match. The host does match.
  - 256 (chat paste, no sender) is split from all five others. Only the host matches.
  - 733 (`payroll-team@kvw-hr.example`) is split from all five others. Same host, different mailbox, and the wording is too different.
  - Pairs: 19-87, 19-256, 19-412, 19-733, 19-958, 87-256, 87-733, 256-412, 256-733, 256-958, 412-733, 733-958.
- **B. Mailbox quota → `[301,640]`, `[142]`, `[875]`: 5 missed pairs.**
  - 142 has no destination, so only the sender matches.
  - 875 is `helpdesk@` rather than `it-helpdesk@`, so only the host matches.
  - Pairs: 142-301, 142-640, 142-875, 301-875, 640-875.
- **C. Gift-card texts → `[64]`, `[523]`, `[810]`: 3 missed pairs.**
  - *(rules.ts)* Only email addresses count as a sender, so a phone number (`+44 7700 900123`) is never a sender signal, even when it is written identically.
  - There is no destination, and the paraphrased wording is under the similarity threshold.
  - Pairs: 64-523, 64-810, 523-810.
- **D. Supplier invoice → `[377,902]`, `[205]`: 2 missed pairs.** 205 comes from `ar@`, so only the host matches. Pairs: 205-377, 205-902.
- **E. Hamper flood → `[33,118,189,270,459,588,744,921]`, `[344,671]`: 16 missed pairs.**
  - The two `winners@` reports form their own group. Same host, different mailbox.
  - Pairs: 33-344, 33-671, 118-344, 118-671, 189-344, 189-671, 270-344, 270-671, 344-459, 344-588, 344-744, 344-921, 459-671, 588-671, 671-744, 671-921.
- **Parcel 158 + 549 → `[158]`, `[549]`: 1 missed pair.**
  - Same phone number and same host, but the phone number is not a sender signal. That leaves the host alone.
  - The wording (one is the SMS itself, one is a colleague quoting part of it) is below the threshold.
  - Pair: 158-549.

**Why one signal is not enough.** *(rules.ts)* The tool compares reports on three signals:
- the same parsed mailbox;
- the same host;
- a wording overlap of at least two thirds, measured on the subject (or on the text when the subject is empty).

After the run, I re-implemented that comparison in `explain-marks.mjs` (output in `explain-marks.txt`). It shows:
- Of the 39 missed pairs, 35 share exactly one signal and 4 share none (the three gift-card pairs, and 142-875).
- All 34 pairs the tool joined share at least two signals (33 share two, 1 shares all three).

This is consistent with a rule that needs two of the three signals. I did not open the file where that threshold is set, so this is an inference, not a reading of the code.

### Ranking observations (not part of the sealed scoring)

- **Ties within a level are ordered by id, not by size or evidence.**
  - After renumbering, the payroll group (3 reports, one opened) moved from 2nd to 5th, behind singletons with the same Priority level.
  - In the tied group `[344,671]`, `decisive` became whichever report had the smaller new id. *(rules.ts)* `assess()` breaks ties with `id.localeCompare`.
  - Partition, levels and the top group did not change.
- **Splitting a campaign also splits its urgency.** Payroll reports 19, 256 and 733 sit at Routine in their own groups, while the rest of the same campaign is at Priority.
- **Some likely-serious reports with `impact: unknown` get Routine:**
  - the director gift-card texts (64, 523, 810);
  - the phone call that pretended to be the bank and asked for the treasury contact (50).
  - *(rules.ts)* By design, only the staff action can produce Immediate. Free text raises a report to Priority only when it matches an English keyword list.
- **Keyword cues work in English only:**
  - Polish "wpisałam hasło" ("I entered my password") and Arabic "أدخلت كلمة المرور" (same meaning) both stayed Routine.
  - The English "Your password expires today" reports (227, 785) went to Priority.

## Order invariance (`invariance.txt`)

| Run | Partition | Order | Top | Levels and decisive |
|---|---|---|---|---|
| Shuffle seeds 1–5, ids kept | same | same | same | same (stdout byte-identical) |
| Renumber, seed 7 (`renumber-map.json`, `output-renumbered.json`) | same | **differs within a level** | same | same levels; `decisive` differs for the `[344,671]` tie |

## Odd inputs (`odd-inputs.mjs` → `odd-results.json`)

Each case was a separate run with a 20 s timeout. Most cases also carry a valid control row (id 2), so the table shows whether only the bad row or the whole batch was refused. Nothing crashed with a stack trace and nothing hung. Every run finished in under 0.5 s, including npm start-up.

| Input | Exit | Result |
|---|---|---|
| `[]` | 0 | `accepted: 0`, no groups. Sensible |
| empty stdin | 1 | stderr "Supply a JSON array on standard input." |
| not JSON | 1 | the same message. Sensible |
| object instead of array | 1 | stderr "Supply up to 200 records.". Refused, but **the message is misleading**: the problem is the type, not the count |
| empty `text` | 0 | row rejected: "Enter the report text before filing it."; control row kept |
| missing fields (only `id`, `text`) | 0 | row rejected: "Choose a reported staff action."; control row kept |
| duplicated `id` | 0 | first row kept, second rejected ("Use a unique integer id from 1 to 999.") |
| `id` 0 / 1000 / `"5"` | 0 | each row rejected with the same id message; control row kept |
| unknown `channel` "Fax" / `impact` "clicked" | 0 | row rejected: "Choose a channel and a staff action from the list." |
| 50,000-character `text` | 0 | row rejected: "Check the text field. Use up to 4000 characters." |
| `<script>alert(1)</script>`, `<img onerror>` in text and subject | 0 | accepted. The CLI output contains only ids, levels and reasons and never echoes report text, so there was nothing to inject. **The web UI's rendering was not tested** |
| Polish and Arabic text | 0 | accepted and grouped without error. The English-only cues are noted above |
| **500 reports** | **1** | **whole batch refused**: "Supply up to 200 records." No partial processing |
| 200 reports | 0 | 200 accepted, 37 groups, 0.44 s |
| 201 reports | 1 | refused, the same message |

## What was NOT tested

- No human analyst compared the grouping or ranking with their own judgment.
- No real mail data, only synthetic reports written by one author: me, an AI agent. The set reflects my own idea of the variation real reports have. Real reports may be messier, or in some ways easier.
- Only one renumbering run, and only five shuffles.
- Only the CLI (`scripts/evaluate.mjs`), not the browser app, so HTML escaping in the UI is untested.
- Performance above the 200-record cap could not be measured, because the cap refuses such batches.
- The set is small (40 reports, 73 same-campaign pairs), so the percentages are rough.

## Files

- `heldout.json`, `answers.json`: the sealed set (made by `build-set.mjs`, which is deterministic).
- `output.json`: raw tool output on the set.
- `score.mjs`: pair scoring, shuffle, renumber and compare.
- `score-result.json`, `score-wrong-pairs.txt`: the scoring output.
- `invariance.txt`, `renumber-map.json`, `output-renumbered.json`: the order-invariance runs.
- `odd-inputs.mjs`, `odd-results.json`: the odd-input runs.
- `explain-marks.mjs`, `explain-marks.txt`: written after the run from `rules.ts`, to explain the misses. Not used for scoring.

Reproduce from this folder, with `T` pointing at a checkout of `725813a`'s `triage/` after `npm ci`:

```sh
(cd "$T" && npm run --silent evaluate) < heldout.json > output.json
node score.mjs score answers.json output.json heldout.json
node score.mjs shuffle heldout.json 1 > s1.json      # seeds 1-5, then: node score.mjs compare output.json out1.json
node score.mjs renumber heldout.json 7 r.json map.json   # then: node score.mjs compare output.json outr.json map.json
node odd-inputs.mjs "$T" > odd-results.json
```
