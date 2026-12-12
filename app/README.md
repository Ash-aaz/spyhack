# ECHO Registry

**Intelligence Evolved · Fictional exercise**

Should Northbridge warn staff that its portal has been compromised? A duty analyst has 24 records and two separate questions. What evidence supports a breach? Did Northbridge authorise the messages announcing a replacement portal?

The analyst traces references and challenges sources (**analysis**), prepares a cited brief for the incident lead (**dissemination**) and revisits decisions as evidence arrives (**feedback**). The carbon-copy stack shows how one article can fill an inbox.

For a tour of the code, [follow a single report from the inbox to the brief](READING-THE-CODE.md). The walkthrough explains why ten extra copies leave the recommendation unchanged and why E-025 changes it.

## Run locally

From `app/`, use Node.js 22.12+ and npm. Install and build before leaving Wi-Fi.

```sh
npm ci
npm test
npm run lint
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local desk](http://127.0.0.1:4173/) and leave the preview running. The build includes the case and fonts. For an offline backup, copy `dist/` to a laptop with Python 3 and run `python -m http.server 4173 --bind 127.0.0.1 --directory dist` from its parent folder. Use the same local URL.

Use a fresh browser profile for the demo. **Reset case** asks for confirmation and clears the local log. Start on **Trace** with 24 items.

## Presenter run of 2 minutes 15 seconds

These are rehearsal targets. Leave 45 seconds for questions. With three presenters, let the duty analyst open, the reviewer take over at 0:55 and the incident lead close from 1:35. Keep one person at the keyboard.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00–0:20 | Point to E-001 and its stack. | “Twenty-two mentions. How many sources? Twenty copies trace to one article. We still don’t know where the article got its story.” |
| 0:20–0:35 | Open **Possible link**, then **Close**. | “The remaining email shares five words with the article. It gives no reference, so we leave the link unresolved.” |
| 0:35–0:55 | Open **Brief**, review the draft, then **Jump to next action** → **Approve brief** → **Trace**. | “Our service desk has reports of replacement messages. We advise caution while the incident review stays open.” |
| 0:55–1:15 | Invite a judge to press **Add 10 copies**. Open **Brief unchanged**, then **Trace**. | “Now we have 32 mentions, still one traced origin. All six paragraphs and our approval hold.” |
| 1:15–1:35 | Select the E-001 slip on the canvas. Press **Exclude from assessment**, then **Restore**. | “Remove that article from consideration and the traced origin count falls to zero. The copies stay on file. The log records both decisions.” |
| 1:35–1:55 | Press **Add record** below the trace to file the pre-classified statement E-025. | “Pasting a statement alone proves nothing. Here, Northbridge has confirmed it authorised no replacement portal. We can warn staff about those messages. The breach remains unverified.” |
| 1:55–2:15 | Open **Brief changed**. Follow E-025 in the first paragraph. | “As incident lead, I can read the original statement and its source grade. The revised brief needs fresh approval. What evidence would you challenge?” |

**For a 30-second tour of the Registry desk**, press **Add 10 copies** → **Add record** → **Brief changed**. “Twenty-two mentions became 32. Still one traced origin. The official statement changes our advice about replacement messages. It leaves the alleged breach unverified.”

On the combined ECHO site, open `/registry/`. Use the top row to return to the cover or switch to another available desk. The standalone build runs without the other desks and omits those links. [Replay the browser checks](scripts/README.md) before judging.

## Check a new statement

Start with the 24 fictional records and open **Type a record** in the inbox. For an internal report or official statement, each matched claim starts as **Unverified** and stays out of the findings until an analyst classifies it.

1. Choose **official statement**, enter **Northbridge Registry** as the source and paste “Northbridge Registry has authorised no replacement staff portal.” Leave **Replacement messages** unverified and press **Add record** in the form. The advice stays at caution.
2. Open the new inbox entry. In **Item** → **Analyst review**, the phrase “authorised no replacement” makes **Authorisation denied** available for **Replacement messages**. Check the source and read the full statement before selecting it. The advice changes to a warning. For a record that only establishes receipt, **Direct receipt only** leaves authorisation open.
3. Each decision saves immediately. In **Analyst log**, press **Undo** beside that decision to see the previous assessment return.

## What the result means

- **What if a citation changes?** A missing or excluded citation in an analyst edit triggers review. If every matched claim in a typed first-hand record is unverified, cite it only in **Gaps**, where it carries an unverified label in print. The desk checks record status. Analysts still have to check whether the evidence supports their wording. Save before leaving the desk.
- **How do we trace a report?** The [engine](src/engine/) follows references such as a named outlet or a quoted address. Circular references count once. Similar wording only suggests a link. Case-specific rules generate the draft locally.
- **Can we trust the source?** The [case](src/case/echo-case.json) supplies grades. E-001 has grade F, meaning reliability cannot be judged. E-025 has grade A for the Registry's own statement. An analyst still has to check authenticity and what the statement actually establishes.
- **What happens on approval?** Approval is local and sends nothing. A reprint uses saved text and shows approval only while the signature matches, review checks pass and no edit is open. For approvals saved before [#21](https://github.com/Ash-aaz/spyhack/issues/21), review the brief and select **Approve brief** again. The [log](src/state/log.ts) uses browser storage when available. Use fictional data only.
- **How was it tested?** Run `node ../docs/evaluation/measure.mjs` from `app/` for the [case replay](../docs/evaluation/measure.mjs). These results apply to the fictional case. Human time saved and general accuracy remain unmeasured. Use the [reviewer sheet](../docs/evaluation/REVIEW.md) with a new reader.
