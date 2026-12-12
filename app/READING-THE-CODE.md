# Reading the Registry code

Start with the Northbridge example. The inbox holds **24 records**, but the summary says **22 reports, 1 source**. Follow that count through the code to see what changes the advice.

## Find the screen

[The site build](../scripts/build-all.mjs) puts the [cover](../home/src/Home.tsx) at `/` and Registry at `/registry/`. [Check](../check/) and [Response](../response/) remain in the repository outside the deployed build.

[main.tsx](src/main.tsx) mounts [App.tsx](src/App.tsx), which chooses the view. The tabs share one case.

| Open | Follow in the code |
| --- | --- |
| `/registry/` | [RegistrySummary](src/components/RegistrySummary.tsx) opens on **Read**. **Add** loads a case and **Decide** shows the suggested action. |
| `/registry/?view=desk` | [Trace](src/components/Trace.tsx) draws the links. Open **Records (24)** in the [inbox](src/components/Inbox.tsx), select E-001, then expand **Recorded references** in [Item](src/components/ItemSheet.tsx) and follow E-003. |
| `/registry/?demo=1` | [The tutorial](src/components/RegistryDemo.tsx) uses a [separate session](src/state/demoSession.ts) so your working log survives the tour. |

## Follow the evidence

1. [**The case file**](src/case/echo-case.json) gives each [record](src/engine/types.ts) an ID, source, time and text. It also defines the claims, decision rules and extra records for the demo.
2. [**claimEvidence.ts**](src/engine/claimEvidence.ts) checks each record against each claim, looking for counterevidence first. E-001 through E-022 mention the alleged breach (C1). E-024 says the review found insufficient evidence. E-023 concerns replacement messages (C2).
3. [**references.ts**](src/engine/references.ts) finds citations. [referenceRoots.ts](src/engine/referenceRoots.ts) follows them back, counting a closed circle once under its earliest record. E-001 and E-003 cite each other. E-001 represents the group.
4. [**traceOrigins.ts**](src/engine/traceOrigins.ts) counts one origin (E-001), 20 copies (E-002 through E-021) and one unresolved email (E-022). Shared wording alone leaves its link uncertain. [assess.ts](src/engine/assess.ts) gives C1 low confidence because nobody confirms the breach first-hand. C2 has moderate confidence. The service desk recorded receipt, but authorisation is still unknown.
5. **`assess()`** chooses the first matching decision rule. E-023 triggers caution while staff check the messages. Changing the displayed confidence alone cannot trigger a warning. [brief.ts](src/engine/brief.ts) turns the findings and action into six sections with citations for [Brief](src/components/Brief.tsx).

Try these steps in order. [The engine tests](src/engine/engine.test.ts) compare the opening case with a [test-only answer key](src/case/answer-key.json).

| Step | Total records | C1 reports / sources | C2 reports / sources | Advice |
| --- | ---: | ---: | ---: | --- |
| Open Northbridge | 24 | 22 / 1 | 1 / 1 | Caution staff |
| Add 10 copies | 34 | 32 / 1 | 1 / 1 | Same advice and brief |
| Add record (E-025) | 35 | 32 / 1 | 2 / 2 | Warn about the messages. E-025 confirms Northbridge authorised no replacement. The breach remains unverified. |

## Replay an analyst decision

[useEcho.ts](src/state/useEcho.ts) appends a timestamped action when you exclude E-001. In [log.ts](src/state/log.ts), `derive()` replays the actions over the original case and `view()` recalculates the assessment, brief and approval status. After both additions, excluding E-001 leaves 31 C1 reports and zero counted sources. The copies stay on file.

Choose **Undo** in the [analyst log](src/components/Findings.tsx). It adds an entry pointing to the exclusion. Replay skips that exclusion and the source returns. Approval is local and sends nothing.

## What leaves the browser

- [New case](src/components/CaseDialog.tsx) parses [pasted text and JSON](src/case/custom.ts) plus [CSV](src/case/customCsv.ts) locally. [The case shelf](src/state/caseShelf.ts) saves imported cases and logs in browser storage. Filing a field note adds an unverified record locally.
- [PDF import](src/case/pdf.ts) uploads the file to [`/api/model/`](../api/model.js). The server reads its text layer with `unpdf` without calling Gemini.
- Requesting [Gemini suggestions](src/case/suggestions.ts) sends all current record IDs, text and source names through that server, including excluded or unverified records. [ModelReview](src/components/ModelReview.tsx) lets the analyst accept or reject suggestions.
- [Analyst chat](src/case/analyst.ts) sends the question, eligible records, findings, rule-based advice and recent log and chat context to Gemini through [the server](../lib/registry-analyst.js). It checks returned quotes and falls back to local notes if the request fails.

## Run it locally

From the repository root, run `npm ci`, `npm run build` and `npm run preview`. [The static preview](../scripts/serve.mjs) serves the cover and Registry at `http://127.0.0.1:4173/` without the API.

From `app/`, run `npm ci` once, then `npm test` for [Registry’s Vitest suite](package.json). For just the Northbridge examples use `npm test -- src/engine/engine.test.ts`. Run `npm run dev` for Registry alone at the URL Vite prints.
