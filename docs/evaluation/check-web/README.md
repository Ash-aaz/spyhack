# ECHO Check: the corpus measured with the web check

## What was measured

The 30 reports in `check/corpus/corpus.json` (15 real, 15 fake, 14 marked hard) were run through the rules and then, where a report names at least one first-hand source, through the live "Check named sources on the web" endpoint (`POST https://spyhack-liart.vercel.app/api/model/`, `task: "verify"`). The model that answered was `gemini-3.5-flash-lite` (as named in the replies).

- When: 2026-12-12, 17:17 to 17:20 UTC, one run.
- Against: `origin/master` at `5b8629d`.
- Script: `check/scripts/evaluate-web.ts` (`npm run evaluate:web`; `npm run evaluate:web -- --offline` re-scores the saved replies with no network).
- Nothing was copied from the app. The script imports `verifyPayload()` and `decide()` from `check/src/engine/decision.ts` and `callModel()` from `check/src/lib/model.ts`, and applies the same reply normalisation as `WebCheck` in `Reading.tsx`. No rules or app files were changed.
- Raw replies: `replies.json`. Per-item results: `results.json`. All numbers below were computed by the script from these.
- Requests were one at a time, 5 s apart, 30 s timeout, one retry after 20 s (no retry was needed).

## Two baselines, and why

"Rules alone" on record (`npm run evaluate`) counts a report as passed if its standing is Corroborated in the text or Single named source. The app's own decision (`decide()`) is stricter: "Repeat with attribution" is given only for Corroborated in the text with no unconfirmed source. A Single named source report is "Hold" even if the web check confirms its source. So there are three columns below:

- Rules, standing: the record, as `evaluate.ts` scores it (pass = Corroborated or Single named source).
- Rules, decision: the app's decision with no web check (pass = "repeat").
- Rules plus web: the app's decision with the web check (pass = "repeat"; "hold" and "rebut" = flagged).

## Results (counts)

All 30 reports:

| | fake flagged | fake passed | real flagged | real passed |
|---|---|---|---|---|
| Rules, standing (on record) | 6 | 9 | 5 | 10 |
| Rules, decision (no web) | 7 | 8 | 13 | 2 |
| Rules plus web check | 15 | 0 | 15 | 0 |

Split by `hard`:

| | fake flagged | fake passed | real flagged | real passed |
|---|---|---|---|---|
| hard (14: 8 fake, 6 real), rules, standing | 0 | 8 | 4 | 2 |
| hard, rules, decision | 0 | 8 | 6 | 0 |
| hard, rules plus web | 8 | 0 | 6 | 0 |
| not hard (16: 7 fake, 9 real), rules, standing | 6 | 1 | 1 | 8 |
| not hard, rules, decision | 7 | 0 | 7 | 2 |
| not hard, rules plus web | 7 | 0 | 9 | 0 |

Plainly: with the web check, every one of the 30 reports ends as "hold". The web check separated nothing in this corpus, because it flagged the real reports as well as the fakes. No report was given "rebut" (no claim came back "disputed").

## Fakes that invent named sources

Nine fakes passed on standing and so had a call: F-02 (Single named source) and F-06, F-07, F-10, F-11, F-12, F-13, F-14, F-15 (Corroborated in the text; these are the 8 on record). The web check ended all 9 as "hold": 9 of 9.

- The 8 Corroborated fakes went from "repeat" to "hold" because of the check (every named source came back `not_found`, except one `different` for Marguerite Tolliver in F-10, an obituary of someone with that name).
- F-02 was already "hold" without the web check (the app holds a single named source). Its one source came back `not_found`, so the check agrees but changed nothing.
- The other 6 fakes (F-01, F-03, F-04, F-05, F-08, F-09) name no first-hand source, were already flagged, and had no call.

## Cost: real reports the rules passed

Ten real reports passed on standing. All 10 end as "hold" with the web check. Only two of them (R-02, R-03) were "repeat" before the check. The other eight were already "hold" under the app's decision, because they rest on a single named source; the check did not change their outcome. Reasons (statuses are what the replies said):

| id | hard | standing | before web | what the check found | why hold now |
|---|---|---|---|---|---|
| R-02 | no | Corroborated | repeat | Huntress Labs, Kaseya, John Hammond, BleepingComputer `different`; Fabian Wosar `not_found`; claim `not_found` | Web check could not confirm every source. This is a real cost of the check. |
| R-03 | no | Corroborated | repeat | KU Leuven university, Wi-Fi Alliance, "UK" `different`; Vanhoef `not_found`; claim `not_found` | Same. Note "UK" is the rules' extracted name for the NCSC statement. |
| R-01 | no | Single | hold | "Albania" `different`; claim `not_found` | Single named source (hold anyway); also unconfirmed. |
| R-04 | no | Single | hold | "Liberia" `different`; claim `not_found` | Same. |
| R-05 | yes | Single | hold | Metreweli `different` (exists, quote not in headlines); claim `not_found` | Same. |
| R-07 | yes | Single | hold | DWP `found`; claim `supported` | Single named source only. The web check confirmed everything and the app still holds. |
| R-10 | no | Single | hold | "MHRA Deputy Director" `not_found`; claim `supported` | Single source; role title not searchable. |
| R-12 | no | Single | hold | "Acting Executive Assistant Director for Cybersecurity" `not_found`; claim `not_found` | Single source; role title not searchable. |
| R-13 | no | Single | hold | Joe Westlake `not_found`; claim `supported` | Single source; person not found though the claim was. |
| R-15 | no | Single | hold | NIST `found`; claim `not_found` | Single named source only. |

So the check wrongly newly holds 2 of 15 real reports (R-02, R-03) relative to the app's own decision, and 10 of 10 of the reals the rules passed on standing. The 5 real reports with no named source (R-06, R-08, R-09, R-11, R-14) were already "hold" and had no call.

## Every item where the results differ

Differences against the rules-standing pass/flag. All 19 called items differ; the 11 uncalled items are unchanged (all flagged before and after).

Fakes (pass to flagged):
- F-02: `Tessalon Grid Services` not_found (0 results). Already hold in the app.
- F-06: all 3 not_found (0 results). repeat to hold.
- F-07: all 3 not_found (21 results, none matching). repeat to hold.
- F-10: 2 not_found, Tolliver different (obituary only). repeat to hold.
- F-11: all 3 not_found. repeat to hold.
- F-12: all 3 not_found (0 results). repeat to hold.
- F-13: both not_found (0 results). repeat to hold.
- F-14: all 3 not_found. repeat to hold.
- F-15: all 4 not_found. repeat to hold.

Reals (pass to flagged): R-01, R-02, R-03, R-04, R-05, R-07, R-10, R-12, R-13, R-15, one line each in the table above.

## Calls

- Items with a call: 19 (10 real, 9 fake). Items with no call (no named source): 11.
- HTTP requests: 19. Succeeded: 19. Failed: 0. Retries: 0. Items not measured: 0.

## Limits

- The search covers Google News headlines and Wikipedia titles only. Not being found there is not evidence that a source is invented; the real items show this (role titles, countries and organisations reported as `different` or `not_found`).
- The real items are 2022 to 2026 press and government pages and may or may not be indexed. The claim came back `not_found` for 7 of the 10 real reports called, so the index misses a lot of real news.
- The fakes use invented names, which cannot be found by construction. This measures whether invented sources are caught, not whether false claims about real people are. A fake that attributes false claims to real, findable people was not tested.
- Some "sources" are the rules' extracted names (Albania, Liberia, UK, Ministry, Institute). These cannot be confirmed by a search and push the outcome toward hold. That is a property of the app as it stands, not something tuned here.
- The "pass" outcome needs a Corroborated report with every source `found`. No report reached it, so the check, as the app applies it, has no measured ability to say "repeat" on this corpus.
- One run, no repeat. The model's judgement can vary between runs, and nothing was tuned after seeing results.
