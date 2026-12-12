# Testing ECHO with new data

The [live exercise](https://spyhack-eight.vercel.app/) uses fictional records. These examples cover local imports, online PDF reading and optional model features. Use invented reports and leave out personal details.

| Desk | Start here | Local files | Online inputs |
| --- | --- | --- | --- |
| Registry | **Add**, then **New case**, one record per paragraph | JSON or CSV up to 64 KB | PDF |
| Check | **Add**, one or several reports | A JSON case file up to 1 MB | PDF, link, image or short clip |
| Response | **Add**, one report per paragraph | JSON or text up to 4 MiB, 200 reports per case | PDF |

Use a PDF with selectable text up to 3 MB. The server reads its text layer without a model. Check paragraph breaks before opening a case. For a scan or Word document, paste the transcribed text.

A new case never replaces the built-in one. **Open cases** lists every case in this browser and switches between them. Cases are stored in the browser only.

---

## Registry (`test/registry/`)

### A. The quick one: paste four paragraphs
1. Open Registry. On the summary, select **Add** then **New case**. In the full desk, select **New case** directly.
2. Paste the contents of `brindle-market-paste.txt` into **Reports**. Press **Open case**, then **Show the evidence** on the summary.

**What you should see:** 4 records, one finding called "All records" with 4 mentions, 2 traced origins and 2 unresolved links. Pasted paragraphs carry no source names or addresses, so Registry can only compare wording. That is the honest result for bare text.

To test the PDF reader, open **New case** and **Import JSON, CSV or PDF**. Choose `brindle-market.pdf`, compare the four paragraphs with the text file and press **Open case**. On the summary, select **Show the evidence** to inspect each record. Leave **Ask Gemini for suggestions** unticked for the same result.

### B. Upload a case file
1. **New case**, open **Import JSON, CSV or PDF**, choose `marlow-footbridge.json`. Give it a name. Press **Open case**.

**What you should see:** 12 records and two findings.
- "Footbridge closing for six months": **8 mentions, 1 traced origin (E-001), 1 unresolved link (E-008)**, and a button **Show 6 copies** on the first article.
- "Weekend ferry shuttle": 1 mention, 1 traced origin.
- Suggested action: seek first-hand evidence for both claims.

2. Things to try:
   - **Show 6 copies**, then hide them again.
   - Click the dashed **Possible link** to E-008 and read why it is only possible.
   - Open **E-010** in the inbox. It is the council saying it has *not* approved a closure. Use the analyst review on the Item tab to record what it says about the claim, and watch the finding change. Undo it in the log.
   - Tick nothing, then try again with **Ask Gemini for suggestions** to compare. The model's suggestions are marked as the model's.
   - Open **Brief**.

`saltmarsh-boathouse.csv` is a second, smaller case in CSV form (6 records: one article, one outlet repeating it, two posts, one unsourced post, and a harbour board statement that contradicts the story). It has not been run on the live site by CLA.

**Format notes.** An address must be a full `https://` address, and a record that cites another must contain that full address in its text. Supported CSV columns: `text` (required), `source`, `type`, `reliability`, `url`, `handle`, `time`.

---

## Check (`test/check/`)

### A. Paste three reports at once
1. Open Check on **Add**. If you have an active case, choose **More** and **New case**. Choose **Paste text** and tick **This is several reports**.
2. Paste the contents of `all-three-reports.txt`. Press **Read it**, then **Show the evidence**.

**What you should see:**
| Report | Standing | Decision |
| --- | --- | --- |
| R-001 (named estates manager and a notice number) | Single named source | Hold |
| R-002 ("sources say", "insiders claim") | Anonymous only | Hold |
| R-003 ("According to the Harbour Herald") | Single named source | Hold |

R-003 is a known weak spot: it only relays other outlets, so it should read "Relayed only", and the rules count one outlet as a named source. Click its sentences to see which one.

3. Click any sentence to see why it got its mark. Re-mark one and watch the standing change. Undo it.
4. On R-001 press **Check named sources on the web**. The estates manager is invented, so she should come back as not found in news headlines or Wikipedia.

### B. A link
On **Add** choose **Link**, paste a link from `links-to-try.txt` and press **Read it**. The page's own text is filed as a report and read like pasted text.

### C. A PDF or image
On **Add** choose **File** and select `college-car-park-notice.pdf`. Press **Read it**. Expect six claims, one named source and a recommendation to hold.

For the image test, select `fictional-post.png`, a made-up social media post, and press **Read it**. The model reads out the text in the image and describes what is shown, and the rules then read that text. This goes to Google's model. It has been tested live with one plain image only, so say what you see.

The three reports are also in separate files (`01-…`, `02-…`, `03-…`) for pasting one at a time.

---

## Response (`test/response/`)

### A. Upload a set of reports
1. Open Response and select **Add** if you have a case open. Choose **Choose file**, pick `tidewater-reports.json`, then **Review reports**. Check the count before you choose **Open case**. On **Read**, choose **Show the evidence**.

**What you should see:** 12 reports in 6 files.
| File | Level | Reports | Why |
| --- | --- | --- | --- |
| C-003 | Immediate | 1 | One person typed in their bank details |
| C-001 | Priority | 3 | Library card renewal; one person opened the link. The sender is written with a capital letter in one report and they still group |
| C-002 | Routine | 5 | Canteen survey, the biggest pile |
| C-004 and C-005 | Routine | 1 each | Two parking-permit emails with identical wording from different senders. They must stay apart |
| C-006 | Routine | 1 | A chat message with no sender |

2. Compare **Urgency** with **Volume**. Check the report behind C-003. Split a report from C-002, give a reason, then undo. Choose **Decide** to read the draft warning. **More** opens **Threats and defences** and **AI review**. Only choose **Ask Gemini** if you want to send the fictional reports to Google.

### B. Plain text and PDF
Use **Add** and repeat with `tidewater-reports-plain.txt` and `tidewater-reports.pdf`. Each contains the same 12 paragraphs. Both produce 12 separate files. C-009 comes first at Priority because it mentions bank details. The paragraphs lack the sender, destination and reported action fields that let the JSON import group reports and mark a disclosure Immediate.

The PDF goes to the server to read the text layer. Check the paragraph breaks before reviewing. Text and JSON are read in the browser.

### C. Odd inputs
Choose `odd-inputs.json` and **Review reports**. The preview identifies three problems in order. The first report is empty, the second uses Fax and the third repeats id 2. Choose **Edit reports** to correct them or **Open 2 valid reports** to continue with the other two.

The Polish report comes first because its action is recorded as shared. Open **Show the evidence**, choose C-001, then **Report**. The image tag appears as plain text.

---

## If something looks wrong

Note the desk, what you loaded, what you expected and what you saw, and tell CLA or add it to issue #34.
