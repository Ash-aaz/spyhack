# Testing Registry with new data

The [site](https://spyhack-liart.vercel.app/) opens on a made-up case. The documents in `test/registry/` are also made up, and they let you try Registry on records it hasn't seen. Use invented or public reports and leave out personal details.

| Start here | Files read in the browser | Files read by our server |
| --- | --- | --- |
| **Add**, then **New case**, one record per paragraph | JSON or CSV up to 64 KB | PDF, or a screenshot of a post |

Use a PDF with selectable text up to 3 MB. The server reads its text layer without a model. Check the paragraph breaks before opening a case. For a scan or a Word document, paste the transcribed text. A screenshot (PNG, JPEG or WebP up to 3 MB) is read by Google's Gemini model and becomes one record.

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

### C. A screenshot of a post

1. **New case**, open **Import a file or a screenshot** and choose `fictional-post.png`.
2. It comes back as one record with the words of the post, and the account as its source. On 12 December this gave the handle `@tw_student_voice` and opened as "1 report, 1 source".
3. Add more screenshots or paste other reports before pressing **Open case** if you want something to trace.

---

## If something looks wrong

Note what you loaded, what you expected and what you saw, and open an issue on the repository.
