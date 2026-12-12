# ECHO Registry

**Intelligence Evolved · Fictional exercise**

Should Northbridge warn staff that its portal has been compromised? A duty analyst has 24 records and two separate questions. What evidence supports a breach? Did Northbridge authorise the messages announcing a replacement portal?

The analyst traces references and challenges sources (**analysis**), prepares a cited brief for the incident lead (**dissemination**) and revisits decisions as evidence arrives (**feedback**). The carbon-copy stack shows how one article can fill an inbox.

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
| 1:35–1:55 | Press **Add record** below the trace. Point to E-025 and the revised advice. | “Northbridge says it authorised no replacement portal. We can now warn staff about those messages. The breach remains unverified.” |
| 1:55–2:15 | Open **Brief changed**. Follow E-025 in the first paragraph. | “As incident lead, I can read the original statement and its source grade. The revised brief needs fresh approval. What evidence would you challenge?” |

**For a 30-second tour of the Registry desk**, press **Add 10 copies** → **Add record** → **Brief changed**. “Twenty-two mentions became 32. Still one traced origin. The official statement changes our advice about replacement messages. It leaves the alleged breach unverified.”

On the combined ECHO site, open `/registry/`. Use the top row to return to the cover or switch to Check and Response. The standalone build runs without the other desks and omits those links. [Replay the browser checks](scripts/README.md) before judging.

## What the result means

- **What if someone types a new report?** Open **Type a record**. For an internal report or official statement, each matched question starts as **Unverified**. The analyst decides what the source directly supports or contradicts. A report of receiving a message alone cannot settle who authorised it. The fixture's pre-classified service desk and registry records still work as shown above.
- **What if a citation changes?** An excluded or missing record cited in an analyst edit triggers review. The desk preserves unsaved wording across tabs in the same session. Save before leaving the desk. Printing uses saved text only.
- **How do we trace a report?** The [engine](src/engine/) follows references such as a named outlet or a quoted address. Circular references count once. Similar wording only suggests a link. Case-specific rules generate the draft locally.
- **Can we trust the source?** The [case](src/case/echo-case.json) supplies grades. E-001 has grade F, meaning reliability cannot be judged. E-025 has grade A for the Registry's own statement. An analyst still has to check authenticity and what the statement actually establishes.
- **What happens on approval?** An analyst can edit, approve and print the brief. Approval is local and sends nothing. The [log](src/state/log.ts) records reversals and uses browser storage when available. Use fictional data only.
- **How was it tested?** Run `node ../docs/evaluation/measure.mjs` from `app/` for the [case replay](../docs/evaluation/measure.mjs). These results apply to the fictional case. Human time saved and general accuracy remain unmeasured. Use the [reviewer sheet](../docs/evaluation/REVIEW.md) with a new reader.
