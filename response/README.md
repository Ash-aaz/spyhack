# ECHO Response

**Fictional exercise.** Response helps the duty analyst decide which staff need help first. Northbridge has 40 reports. Twelve concern an annual training notice, but one of the two payroll reports says a member of staff has already shared bank details.

Response is one desk on the ECHO site. Start on `/response/` for the Manchester challenge. The [NCSC AI3 question](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response) motivates a transparent baseline for prioritising reports under pressure. [CC4](https://www.ncsc.gov.uk/collection/problem-book/cross-cutting/cc4-make-phishing-thing-past) supplies the phishing context. The prototype uses local rules by default. An analyst can request an optional Gemini review. It cannot establish that a message is genuine or that the sender controls the reported mailbox.

## Run the desk

The repository root assembles the shared cover and the desks present in the checkout. Run `npm run build` and `npm run preview` there to use all available routes.

For this desk alone, use Node 22.14 or later with npm. Run the following inside `response/`.

```sh
npm ci
npm test
npm run lint
npm run build
npm run preview
```

Use the loopback address printed by Vite. The standalone page omits links to other desks. A local production build serves its own scripts, styles and fonts. The exercise needs no external service or key. A first installation requires the packages or a populated npm cache. Reloading a hosted page still requires access to its static files.

### Optional video

Filing a fictional report containing ROSHAN in the built-in example opens the photo. Named cases do not trigger it. When the browser is online, the same window loads Rick Astley’s official YouTube player. YouTube receives the site origin and normal browser request data. The player uses a fixed video address and receives no report fields. On a local preview, use `localhost` since YouTube may refuse a numeric loopback address.

If autoplay is blocked, press Play. **Hide video** removes the player and **Close both** returns to the filed report. **Watch on YouTube** opens the official video in a new tab. When the browser reports it is offline, only the photo opens.

## Rehearse the decision

Choose **Try the example** on **Add**, then read the recommended first action. **Show the evidence** opens the queue. Choose **Show instructions** beside it to follow the selected report, evidence and staff warning. **More** opens the case list, log, review and reference material.

For your own fictional case, paste paragraphs or choose a text or JSON file up to 4 MiB. A PDF up to 3 MiB goes to the site's server for text extraction without a model. Scans without text need a transcription. Check the paragraph breaks. Choose **Review reports** to see the grouping, errors and any overflow before saving. Fix rejected rows or explicitly accept the valid ones. Download any rows beyond the first 200 valid reports separately. See the [four sample files](../test/README.md#response-testresponse).

1. Compare **Review first** (C-002, two payroll reports) with **Most reported** (C-001, twelve training notices). Select **Volume** and **Urgency** to see the two orderings. Volume does not change the rule suggestion.
2. Open **R-026** in the evidence. The reported staff action is separate from the words of the message. Return to **Evidence** to inspect the sender, host and wording comparison.
3. Select **C-003**, then **Wording**. Open **R-028**, the library reservation on a shared booking service. Split it and record the reason. The new file leaves the original reports intact. **Undo last** restores the old grouping and retains the correction in the log.
4. In **C-008**, follow the possible link to **C-009**. Read R-037 and confirm the common works order before merging. The shared wording alone did not justify an automatic merge.
5. On **C-002**, use **Change urgency** to record a judgement or follow **Review warning** to inspect the citations. Editing withdraws approval. Approval is local. The desk never sends a warning or blocks an address.
6. **Add report** accepts fictional plain text. Try an unfamiliar subject, omit the sender, and record what the person did. **Reset** restarts the exercise. Named cases survive a reload. Switch or close them in **More** under **Open cases**.

## What the rules do

- A batch replays fixed report IDs in numerical order. Intake appends one new report. An automatic join requires two of three matching fields against **every** existing member of exactly one file. An ambiguous match starts a separate file. Analyst decisions and edits protect an existing file from automatic additions.
- The sender comparison ignores capitalisation across a reported mailbox and removes formatting from complete phone numbers of 7 to 15 digits. Original reports keep the supplied spelling. A telephone prefix is never inferred. Distinct addresses that differ only by case can therefore be confused. Destination comparisons use the host and ignore paths and query strings. No reported address is visited.
- A shared mailbox domain or a single matching field can suggest that you compare two files. Neither is sufficient to join them automatically. **Keep separate** dismisses the suggestion on both files, writes to the log and can be undone. Adding or moving reports lets the desk suggest the link again.
- Wording uses the subject if present, otherwise the report text. Compare sets built from the first 40 terms of at least three characters. At least three terms must match and the intersection must cover two thirds of the union. A possible link is a prompt to inspect particular reports.
- A reported disclosure or payment suggests **Immediate**. Opening a link or file, or an English cue about sensitive activity, suggests **Priority**. Everything else starts at **Routine**. The strongest cue sets the file's suggested urgency. Ties between files use the file number. Any of these judgements can be wrong.
- The immutable source list belongs to the current file. Splitting or merging starts fresh drafts and urgency decisions. **Undo last** restores the previous state without reusing report IDs. Up to 50 recent changes can be undone. Reset starts a new exercise.

## Evidence and limits

| Synthetic exercise | Correct joins | False joins | Missed joins | Report pairs correctly kept apart |
| --- | ---: | ---: | ---: | ---: |
| 40 demonstration reports, labelled by the author | 106 | 4 | 2 | 668 |
| 40 separate reports, sealed by the independent CLA evaluator | 34 | 0 | 39 | 707 |

The built-in register produces nine files for nine labelled events. Four erroneous joins involve R-028 and both misses involve R-037. On this set, pair precision is 106/110 and recall is 106/108. The two known manual corrections recover the intended memberships.

The independent test of `725813a` identified the urgent single report first, yet returned 28 groups for 18 intended events. It joined 34 of 73 related pairs. All 34 automatic joins were correct on that small set. Variations in sender, missing fields, telephone numbers and paraphrases split related reports. A single shared service can also merge unrelated events. **Inspect other files before acting.** Both tests use synthetic data. Neither measures time saved by an analyst or field accuracy.

The [sealed hashes](https://github.com/Ash-aaz/spyhack/issues/9#issuecomment-7652333187) match [both independent files and the recorded output](https://github.com/Ash-aaz/spyhack/tree/b7381185c63f2a08941101f62d1cc5df11e527ee/docs/evaluation/triage). The original rules reproduced the output byte for byte. Keep that result with the evaluated version when comparing later changes.

### Review after changing sender comparison

We ran the same 40 published reports again after allowing capitalisation differences and formatted telephone numbers. The revised rules joined 38 related pairs, joined no unrelated pairs and missed 35 of 73 related pairs. They still put the reported payment first. These figures are a retrospective comparison on known synthetic data.

Run `node scripts/review-links.mjs` from this directory to count the suggestions before a person acts. The desk suggested 16 distinct pairs of files. Eleven connected related reports and covered the 35 missed report pairs. Five suggestions connected unrelated files. Accepting everything would therefore introduce mistakes. Suggested links are excluded from the automatic results.

### Second blind evaluation

On [40 fresh fictional reports](../docs/evaluation/response-2/), the rules put the disclosure first, joined 35 correct pairs, joined no unrelated pairs and missed 36 of the 71 related pairs. Five shuffles with IDs preserved produced byte-identical output. Review suggested links before relying on the grouping.

## Repeat the checks

```sh
npm test -- --reporter=verbose --disableConsoleIntercept
npm run measure
npm run --silent evaluate < /path/to/fictional-reports.json
npm run test:browser
```

The first command prints the demonstration pair audit. The browser rehearsal requires Playwright and Chromium on the review machine. Set `PLAYWRIGHT_PATH` to the absolute Playwright package directory if it is installed elsewhere. Build first. The script serves the production files on loopback, exercises the desk offline, simulates an unavailable clipboard and intercepts YouTube and model requests with test responses. It checks both 1280×720 and 1440×900.

The evaluator reads a JSON array up to 4 MiB and groups the first 200 valid reports. It returns the starting index and count of any unprocessed rows. Use unique integer IDs from 1 to 999 and blank strings for missing optional fields. The fields `channel` and `impact` use the choices in [records.ts](src/records.ts). The result gives rejected rows and ranked groups with their member IDs, decisive report and reason. The evaluator does not load the exercise or its answer key.

```json
[{"id":1,"channel":"Email","impact":"unknown","subject":"Winter room booking","sender":"office@centre.example","destination":"rooms.centre.example","text":"A booking reminder was reported."}]
```

## Optional AI review

Select a file and open **AI review** to see the scope before clicking **Ask Gemini**. Only this button sends data to `/api/model/` for Google Gemini. The request contains IDs and full report text for up to 80 reports, selected file first, and the IDs of the reports under review. Details entered in free text are shared. Only use fictional examples.

Expand each quotation to inspect the original report. The server and client check citations. An exact quote can still support a mistaken conclusion. Review both sides before merging. A proposed urgency or draft requires a separate decision. Approval is always local. Rejections are remembered for that report grouping until another review, case change or reset.

The standalone preview has no model endpoint. Cancelling, a missing service or a 25-second client timeout leaves local rules available. **Threats and defences** explains the limits of the checks.

## Operating boundaries

- Use fictional information only. The exercise is held in memory. Named cases store reports and analyst actions in this browser under `echo.response.v1.*`. Anyone using that browser profile can read them. Close a case to remove it. Exports and duplicates copy the reports only. Inspect copies and printouts before sharing.
- The production content policy permits same-origin connections and the fixed YouTube frame described above. It prohibits inline scripts, form submissions and embedded objects.
- Unknown addresses remain inspectable text. Indicator exports omit paths and query strings and break up addresses. The editable draft is human-authored once changed. The visible checks for addresses and invalid references do not guarantee an edit is correct or safe to distribute.
- Reports are limited to 4,000 UTF-16 code units and the register to 200 reports. Pairwise comparisons can grow quadratically. On one arm64 Mac running Node 22.14, grouping, ranking and computing the first file’s alternatives took a median 0.56 ms for 40 exercise records and 6.96 ms for 200 (five copies with fresh IDs). The 95th percentiles were 1.27 ms and 7.25 ms. These are 31 local runs after three warm-ups. The measurements exclude the UI, startup and I/O.
- There are no per-report service charges. An operational trial would need authorised intake, access restrictions, retention controls and representative multilingual data. Measure missed escalations and analyst decision time against the existing process before considering wider use.
