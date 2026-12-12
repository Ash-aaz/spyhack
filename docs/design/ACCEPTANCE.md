# Northbridge / Shared app acceptance checks

Use the [MVP branch](https://github.com/Ash-aaz/spyhack/tree/mvp-prototype) for this exercise. The [team decision](https://github.com/Ash-aaz/spyhack/issues/1#issuecomment-7651344586) changes how exclusion appears in the archived storyboard. These are expected outcomes, not measured results.

## Run the case

Read the allegation counts in the order **mentions / traced origins / unresolved links**. The inbox retains every filed record. The findings count evidence in the active assessment. A dependent copy still mentions the allegation but cannot replace an excluded origin.

| Action | Inbox | Allegation | What the analyst should see |
| --- | ---: | --- | --- |
| Load Northbridge | 24 | 22 / 1 / 1 | E-001 has 20 explicit copies. E-022 has no citation. E-025 is absent. |
| Inspect E-017 and follow its reference | 24 | 22 / 1 / 1 | E-001 opens. Reading a source changes no findings. |
| Exclude E-001 | 24 | 21 / 0 / 1 | Preserve the excluded article and mark its dependent copies. Leave the replacement assessment alone. |
| Undo exclusion | 24 | 22 / 1 / 1 | Restore the assessment and retain the analyst's intervention in the log. |
| Add ten copies | 34 | 32 / 1 / 1 | No increase in confidence, new origin or change in the recommendation. |
| Exclude E-001 again | 34 | 31 / 0 / 1 | The 30 copies still have no eligible origin. E-022 remains unresolved. |
| Restore E-001 | 34 | 32 / 1 / 1 | The same article becomes eligible again. |
| Add the independent record | 35 | 32 / 1 / 1 | E-025 resolves the replacement authorisation question. The compromise remains unverified. |
| Undo that record | 34 | 32 / 1 / 1 | Remove the denial from the judgement and all live citations. Reopen the authorisation question. |
| Reset, then add the record first | 25 | 22 / 1 / 1 | The same warning is justified without any extra copies. |

## Item and brief checks

- **E-017** — Preserve the record verbatim. Make the explicit reference keyboard accessible. Opening it should reveal who reported the original allegation, when and with what limitations.
- **E-022** — Show the repeated phrase and the missing citation. A suggested relationship must never appear as an explicit reference.
- **E-023 and E-024** — Receipt establishes that messages circulated. An incomplete review does not establish that the portal is safe.
- **Before E-025** — Advise caution while checking authorisation. No reference to a record still outside the file.
- **After E-025** — Warn about the unauthorised replacement. Request independent incident evidence. A denial of authorisation cannot establish or disprove a breach.
- **On review** — Keep source links usable, flag edits in blue pencil, display the analyst's initials and approval time, and require fresh review when a material judgement changes. The offline template must identify itself.

## Demonstration conditions

Test the production build without external network access at 1280 × 720 and 1440 × 900. Check the decision, action controls and both findings at default zoom. Reach an explicit reference, exclusion, restoration and approval from the keyboard. Verify that a log entry records a reversal and that a reset is repeatable. Report the build SHA, observed result and first failing step in [issue #1](https://github.com/Ash-aaz/spyhack/issues/1).
