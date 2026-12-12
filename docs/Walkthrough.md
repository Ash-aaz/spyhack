# ECHO · A first run through all three desks

Use fictional records for the walkthrough. Open [the cover](https://spyhack-liart.vercel.app/) to choose a desk. **Tutorial** starts a short exercise at any time. **Exit demo** returns to the case you left. Each desk has a separate set of cases.

## Start with Response

[Try the Response tutorial](https://spyhack-liart.vercel.app/response/?demo=1) · [Open the full desk](https://spyhack-liart.vercel.app/response/)

Imagine you are covering the Northbridge security inbox. Forty people have reported suspicious messages. Some forwarded the same notice. You need to decide whom to help first and what other staff should hear.

1. Compare **C-001** with **C-002**. Twelve people reported a training notice. Only two reported the payroll message. Select C-002.
2. Compare the two accounts. **R-026** says someone actually entered bank details. That reported action makes the payroll file immediate. The desk has no independent evidence of what happened to the account.
3. Choose **Open Response**. Compare **Volume** with **Urgency**. Volume answers which message was reported most often. Urgency uses the strongest reported impact in a group. You can inspect the reason in **Evidence**.
4. Follow **R-026** to read the original report. Check that reports in the same file really belong together. The grouping rules use features such as the sender, site and wording. Related reports may still end up in different files.
5. Practise correcting a decision. Split one report, enter the reason if prompted, and check the resulting files. **Undo last** restores the previous state. Check the evidence again after any merge or split.
6. Open **Staff warning**, read the proposed wording and references, then **Approve locally**. The desk records the decision. It sends no email, takes no action on a bank account and blocks no messages.

**To try your own set**, choose **New case**, paste fictional reports separated by a blank line and select **Review reports**. Check the preview before **Open case**. A plain report carries only the information you supply. Use the JSON example for structured impact fields. Named cases retain their work in this browser where storage is available. Duplicating or exporting a Response case copies reports only. The built-in exercise resets on reload.

## Follow the evidence in Registry

[Try the Registry tutorial](https://spyhack-liart.vercel.app/registry/?demo=1) · [Open Registry](https://spyhack-liart.vercel.app/registry/)

1. Start from the Northbridge example with 24 records. Twenty-two mention a possible portal compromise. Of those, 20 copy E-001 and E-022 has an unresolved link. A traced origin does not prove a claim.
2. Select **Show 20 copies** on E-001. Select **Hide 20 copies** to stack them again. Exploring the diagram leaves the findings and analyst log unchanged.
3. **Add 10 copies** raises the first count from 22 to 32. There is still one traced origin. **Add record** introduces E-025. It speaks to whether replacement messages were authorised. It cannot establish a portal breach.
4. Inspect **Brief**, its citations and any proposed edits. Approve the brief, exclude a cited origin, and check that the previous approval no longer holds. Undo the exclusion in the analyst log.

### A case the judges can change

Open **New case** and choose **Use example** for an unrelated library case. Alternatively, paste these two records and choose **Open case**.

```text
The blue line closes until noon.

Trains on the blue line stop for repairs.
```

**Edit claims** lets you name the claim and enter literal search terms such as `blue line`. The initial view traces every record if you leave claims blank. Open an item to mark it first-hand and review what it establishes. Changing a claim clears its old reviews and confidence. The log supports undo.

With **Ask Gemini for suggestions** selected, ECHO sends the record IDs, source names and text through its server to Google. Leave it unticked to use local rules. Use public or fictional material only. Quotations must occur in the cited records. Check the meaning yourself before accepting a suggestion. A model can misread a real quote. Accepted links are shown as analyst decisions and can be undone.

**Open cases** switches files. Export and reimport a Registry backup to move it between browsers. Review imported approvals again on the receiving device.

## Read a story in Check

[Try the Check tutorial](https://spyhack-liart.vercel.app/check/?demo=1) · [Open Check](https://spyhack-liart.vercel.app/check/)

1. Select the sentence marked **ANON**. The report attributes the claim to a correspondent whose identity is withheld.
2. Trace the five reports. Look at the words each one copied and the source the chain leads back to.
3. Open the full desk. Choose an example or paste text and select **Open case**. For more than one report choose **Several reports**. Select a sentence to inspect or correct its source label.
4. Read **Sheet** and **Limits** before deciding what to repeat. A writer can invent a named source. The attribution label alone cannot establish that the person exists or that the claim is true.

## Rehearse before presenting

- Start the tutorials in a fresh browser profile. Confirm the controls fit the projector and that you can return to each working desk.
- Keep the supplied fictional desktop case ready even if the network is unavailable. The portable Registry build runs from `app/offline/ECHO-Registry.html` after `npm --prefix app run build:offline`.
- Keep judge material public or fictional. Export important cases before clearing browser storage or moving devices.
- For an actual time comparison, use [the reviewer exercise](evaluation/REVIEW.md). Record completion times and incorrect answers separately. Software tests cannot establish how much time a person saves.

For the combined browser check, build from the repository root with `npm run build`, then run `node scripts/site-smoke.mjs` with Playwright and Chromium available. Set `PLAYWRIGHT_PATH` to the installed Playwright package if needed and `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome. This test uses sample model replies and blocks external requests.
