# Northbridge evaluation

**FICTIONAL EXERCISE** · [Evaluation issue](https://github.com/Ash-aaz/spyhack/issues/3) · [Shared acceptance checks](https://github.com/Ash-aaz/spyhack/blob/248de02480a1d976f07c415cb0bc689804c2e653/docs/design/ACCEPTANCE.md)

**Ten extra copies changed the mention count from 22 to 32. All six brief paragraphs, their citations and the analyst’s approval stayed intact.** On [f09b6fd](https://github.com/Ash-aaz/spyhack/commit/f09b6fd9f96e7b312da21217bf51494ec9a3c023), adding E-025 changed the advice about replacement messages and withdrew approval. The breach remained unverified. A separate social-post control still produced an unsupported warning.

## What was tested

On 12 December 2026, the app passed 24 existing tests, lint and the production build. In Chromium 151.0.7922.34, the production preview loaded its fonts locally at 1280 × 720 and 1440 × 900 with no off-host requests, failed requests or console errors. The placeholder displayed the question and both opening counts. There were no controls. **Item navigation, interactions and keyboard checks remain blocked on this build.**

The table records a replay through the case and state modules. Counts are **mentions / traced origins / unresolved links** in the active allegation assessment. The inbox retains excluded records. The read-only second step checks the link in the data. Screen navigation needs its own check.

| Step | Action | Inbox | Expected | Observed | Other observation |
| ---: | --- | ---: | --- | --- | --- |
| 1 | Open the case | 24 | 22 / 1 / 1 | 22 / 1 / 1 | E-022 was unresolved |
| 2 | Inspect E-017 | 24 | 22 / 1 / 1 | 22 / 1 / 1 | Explicit reference to E-001 |
| 3 | Exclude E-001 | 24 | 21 / 0 / 1 | 21 / 0 / 1 | 20 copies depended on the excluded article |
| 4 | Undo exclusion | 24 | 22 / 1 / 1 | 22 / 1 / 1 | Original assessment restored, reversal logged |
| 5 | Add ten copies | 34 | 32 / 1 / 1 | 32 / 1 / 1 | No change to paragraphs, citations, confidence or action |
| 6 | Exclude E-001 again | 34 | 31 / 0 / 1 | 31 / 0 / 1 | 30 copies depended on the excluded article |
| 7 | Restore E-001 | 34 | 32 / 1 / 1 | 32 / 1 / 1 | Step 5 assessment restored |
| 8 | Add E-025 | 35 | 32 / 1 / 1 | 32 / 1 / 1 | Replacement finding moved from 1 / 1 / 0 to 2 / 2 / 0 |
| 9 | Undo E-025 | 34 | 32 / 1 / 1 | 32 / 1 / 1 | Prior brief restored with no live E-025 citation |
| 10 | Reset, then add E-025 first | 25 | 22 / 1 / 1 | 22 / 1 / 1 | Same judgement and action as step 8 |

Of 22 expected directed references in the opening [answer key](../../app/src/case/answer-key.json), the findings contained 22, with zero missing and zero extra. These are links between records. The 22 allegation mentions count records. Every cited ID in the ten template states existed in the file. An existing citation can still be used incorrectly.

## Challenge the evidence

**Open finding.** Add a social post saying “I heard that Northbridge Registry has authorised no replacement staff portal.” The template warns of an unauthorised replacement without an official denial. Filing and then undoing E-025 leaves the same warning. The social post alone should leave authorisation unresolved. [Reproduction](https://github.com/Ash-aaz/spyhack/issues/3#issuecomment-7651647240)

**Verified fixes.** On [6d2afbf](https://github.com/Ash-aaz/spyhack/issues/3#issuecomment-7651571110), two paragraphs changed with volume, and confidence alone could change a factual claim. On f09b6fd the copied reports preserved approval. Raising allegation confidence to moderate, raising replacement confidence to high or adding a second receipt left the advice at caution. Filing E-025 and excluding E-023 retained the warning without asking again about authorisation.

## Action plan controls

Each of the first three [controls](../Operation-ECHO-Action-Plan.md#prove-it-works) uses a separate fictional input. The fourth uses the Northbridge sequence above. No human performance or general accuracy estimate follows from these examples.

| Input | Observed result |
| --- | --- |
| One article and 19 explicit copies | 20 / 1 / 0. All 19 copies traced to E-101. |
| Three first-hand records with similar wording | 3 / 3 / 2. All three stayed distinct. Two possible links caused no merges. |
| One scheduled replacement notice and ten explicit shares | 11 / 1 / 0. Repetition left advice and confidence levels unchanged. There was no malicious verdict, but the template inferred staff receipt from a schedule alone. |
| Exclude and restore E-001 | The replacement finding stayed identical. Restoration recovered the prior assessment both before and after the extra copies. |

## Repeat the checks

Run from the repository root on the commit under review. The replay uses the app’s installed Vite to load its TypeScript modules. It does not start a listening server or change an analyst’s session.

```sh
npm --prefix app ci
npm --prefix app test
npm --prefix app run build
npm --prefix app run lint
node docs/evaluation/measure.mjs
npm --prefix app run preview -- --host 127.0.0.1
```

[The replay](measure.mjs) prints observations as JSON. A successful exit means the measurement ran. Compare its observations with the table, check the app tree hash and verify `appClean` before attributing a result to a commit. The reference app tree is `52136688ec02b9268e5593cba5fdc338d0de29e6`.

For the browser run, use a fresh profile, allow only the local preview, and repeat the sequence at both sizes at default zoom. Reach the explicit reference, exclusion, restore and approval by keyboard. Inspect E-022’s explanation. Edit the next action, visit a citation and return. Check the edit survives, approval clears on a material change, undo is logged, and reset works twice. Record the first failing step, affected IDs and any metadata-only changes separately.

## Human review

**No participants in this run.** Give an unbriefed teammate the [reviewer sheet](REVIEW.md). Present the 24 records, then ten copies, then E-025. Use the same sequence for the register-only and ECHO conditions. Use separate first-time reviewers where possible, and label repeat attempts as rehearsals. Record raw timings, errors, assistance and the number of reviewers in each condition.

For the register-only condition, run `node docs/evaluation/measure.mjs register-1` and show only its output. Repeat with `register-2` and `register-3` after collecting each response. These snapshots contain 24, 34 and 35 verbatim records respectively, with fixed exercise times. Keep this results page and the answer key out of view.
