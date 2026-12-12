# ECHO complete test

**Since 17:30 on 12 December, sections 3 and 4 (Check and Response) no longer apply to the live site, since Registry is the only desk; they are kept here for the code that is still in the repo.**

## Run of 12 December, 17:14 to 17:32 GMT, live site at commit 3095340

Run in headless Chrome (puppeteer, 1280x720), localStorage cleared before each section. The run started against commit 5b8629d (three desks). At about 17:29, part-way through, the site was redeployed at 3095340 ("Registry is the only desk"): from then on `/check/` and `/response/` returned 404, so sections 3 and 4 could not be run. Sections 0 to 2 were run before the deploy (0.1 to 0.3 on three desks); 2.6, 5.1 and 5.4 were run on 3095340.

**Counts (53 steps):** 21 pass, 0 fail, 1 different, 30 not run, 1 needs a person.

**FAIL:** none.

**Different:**
- 5.4. Did: tabbed 12 times from the top of `/registry/?view=desk`. Expected: focus visible and the main action reachable. Saw: an outline on the first 11 stops (header buttons, Trace, the two claim buttons, Fan out copies); the 12th stop had no visible outline; I did not tab far enough to reach **Add 10 copies**.

**Not run:** 3.1 to 3.15 and 4.1 to 4.14 (desks removed from the live site at 17:29); 5.2 (out of time; would spend model calls).

**Model calls:** 1 (2.6, Registry new case with Ask Gemini ticked: two suggested claims came back, marked as Gemini's, with quoted records).

Printing was not tried. 3.8 (clip) was not reached.

One pass through everything the site does, using the documents in this folder. Allow 25 minutes for one person, or 10 with three people taking a desk each. Site: https://spyhack-eight.vercel.app/

**How to record a result:** write P (pass), F (fail) or S (skipped) beside each number, and for an F write what you saw. Send fails to CLA or add them to issue #34.

**"Seen working" column:** the result of the run below: Pass with the time it was seen, FAIL or Different with what happened, Not run with the reason, or Needs a person.

Everything in `test/` is invented. Don't load real personal data.

---

## 0. Before you start
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 0.1 | Open the site in Chrome at full screen | Cover page with three desks and a guided demo button | Pass 12 Dec 17:15 (three desks then; since 17:29 the cover offers Registry only, with "How Registry answers each challenge") |
| 0.2 | Open each desk from the cover, then come back with the **ECHO** link | Each desk loads; the switcher lists the other two | Pass 12 Dec 17:15 (all three desks loaded and ECHO returned to the cover; since 17:29 /check/ and /response/ return 404) |
| 0.3 | Press **Tutorial** on each desk | A short guided exercise starts and can be left | Pass 12 Dec 17:16 (all three tutorials started at Step 1 of 3 and **Exit demo** returned to the desk; Check and Response no longer live) |

## 1. Registry: built-in case
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 1.1 | Open Registry, **Show the evidence**, **Reset case** | 24 records; first finding reads 22 mentions, 1 traced origin, 1 unresolved link | Pass 12 Dec 17:19 (Records (24); 22 mentions, 1 origin, 1 unresolved. **Reset case** asks for confirmation: press **Reset case** a second time) |
| 1.2 | **Show 20 copies** (on E-001), then **Hide 20 copies** | Copies fan out and stack again; counts do not change | Pass 12 Dec 17:19 (copies fan out, button becomes **Hide 20 copies**, then stack again; 22/1/1 unchanged) |
| 1.3 | Click the dashed **Possible link** | A slip explains the shared words and says wording alone proves nothing | Pass 12 Dec 17:19 (slip quotes "compromised before the morning shift" and says we cannot tell whether the two reports used the same source) |
| 1.4 | **Add 10 copies** | Mentions 22 → 32; origins stay at 1; the brief does not change | Pass 12 Dec 17:20 (mentions 32, origins 1, Records (34), "Brief unchanged") |
| 1.5 | Select E-001, **Exclude from assessment**, then **Restore** | Origins 1 → 0 and back; both actions in the log | Pass 12 Dec 17:24 (mentions 32 to 31, origins 1 to 0 and back; both lines in the log) |
| 1.6 | On the **Trace** tab, **Add record** | E-025 is filed; the suggested action changes, old one struck through | Pass 12 Dec 17:24 (E-025 filed; old action struck through, new "Warn staff about the unauthorised replacement messages", "Brief changed") |
| 1.7 | Open **Brief**, click a citation, edit a paragraph, approve | The cited record opens; the edit shows as yours; approval is recorded | Pass 12 Dec 17:25 (citation E-024 opened the Item tab; edit shows "Analyst edit"; "Approved by AJ" and log line) |
| 1.8 | Undo an action in the analyst log | The earlier state returns and the log keeps both lines | Pass 12 Dec 17:25 (undid "Added E-025": Records (34), action reverted; log keeps the original line plus "Undid: ...") |
| 1.9 | Reload the page | The case and log are as you left them | Pass 12 Dec 17:25 (reload opens on the summary, now "32 reports, 1 source"; **Show the evidence** shows the same records, action and log) |

## 2. Registry: your own case
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 2.1 | From the summary, **1 Add** then **New case** (on the full desk, **New case** directly). Paste `registry/brindle-market-paste.txt` into the **Reports** box (the first box is Decision), **Open case** | 4 records; "All records": 4 mentions, 2 origins, 2 unresolved links | Pass 12 Dec 17:26 (4 records; All records: 4 mentions, 2 origins, 2 unresolved) |
| 2.2 | **New case**, **Import JSON, CSV or PDF**, `registry/marlow-footbridge.json` | 12 records; finding 1: 8 mentions, 1 origin (E-001), 1 unresolved (E-008), **Show 6 copies**; finding 2: 1 mention | Pass 12 Dec 17:27 (12 records; finding 1: 8, 1 (E-001), 1 (E-008), Show 6 copies; finding 2: 1 mention) |
| 2.3 | Same with `registry/saltmarsh-boathouse.csv` | 6 records; 5 mentions, 1 origin, 1 unresolved (E-005) | Pass 12 Dec 17:27 (6 records; 5 mentions, 1 origin, 1 unresolved E-005) |
| 2.4 | Upload `registry/brindle-market.pdf` | Choose **Show the evidence** after opening. The four records match the text file | Pass 12 Dec 17:27 (opened straight into the workspace from the desk; 4 records E-001 to E-004, same counts as 2.1) |
| 2.5 | In the Marlow case press **Records (12)**, choose **E-010**, and under Analyst review set the claim to **Counterevidence**; then **Undo** in the log | The finding changes; undo restores it | Pass 12 Dec 17:28 (set E-010 to Counterevidence: "Against E-010"; Undo restored "Against [none]") |
| 2.6 | **New case**, paste `registry/brindle-market-paste.txt`, tick **Ask Gemini for suggestions**, **Open case** | Suggestions arrive marked as the model's, each with quoted words; nothing counts until accepted. If the model fails, one sentence says so and the rules still run | Pass 12 Dec 17:31 (model call 1: "Gemini · 2 to review", two suggested claims with quoted records and search terms, Accept / Reject; trace unchanged until accepted) |
| 2.7 | **Open cases**: switch between your cases and Northbridge | Each case is exactly as you left it | Pass 12 Dec 17:28 (Northbridge 22/1/1, Marlow with its undo log, Saltmarsh 5/1/1, each as left) |
| 2.8 | Try a broken file: rename any `.txt` to `.json` and upload | A plain reason, no crash | Pass 12 Dec 17:28 ("Choose a valid JSON or CSV file. Check the example files for the expected layout." No crash) |

## 3. Check
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 3.1 | On Add, paste `check/01-named-sources.txt`, **Read it** | Read step: "Hold this one", Single named source, 3 claims | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.2 | Paste `check/all-three-reports.txt` and tick "This is several reports" | R-001 Single named source, R-002 Anonymous only, R-003 Single named source (R-003 should be Relayed only: known weak spot) | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.3 | Click a sentence | Its mark, the exact words that matched, and controls to change it | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.4 | Change a sentence's mark, then undo in the log | The standing recalculates and returns | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.5 | Paste a link from `check/links-to-try.txt` | The page's own text is filed and read | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.6 | Add `check/fictional-post.png` | The post's text is read out; a description says it is a screenshot of a social media post; standing: Unsourced | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.7 | On Add choose **File** and add `check/college-car-park-notice.pdf` | The PDF's text is filed and read: 6 claims, Single named source, Hold | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.8 | Add a short clip (your own, under 3 MB) | A transcript is filed and read | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.9 | **Check named sources on the web** on 3.1 | Priya Raman comes back not found; it says it looked in news headlines and Wikipedia | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.10 | Read the decision | One of: repeat with attribution, hold, rebut, with the reason | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.11 | Open the sheet and print it | One page with the standing, sources, cautions and limits | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.12 | **More**, then **Limits** | The measured numbers (16 of 30) and what the model can and cannot do | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.13 | Load the built-in planted story (under More on Add), then **More**, **Trace across reports** | 5 reports, 1 traced origin, the circular citation flagged | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.14 | Set confidence on one report, add a second | The second starts unset; the first keeps its value | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 3.15 | Paste something odd: nothing, one word, 50,000 characters, pasted HTML | No crash; HTML shows as text | Not run: /check/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |

## 4. Response
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 4.1 | Open Response, **Try the example**, **Show the evidence** | 40 reports in 9 files; **Review first** is the 2-report payroll file, **Most reported** the 12-report training notice | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.2 | Switch **Urgency** / **Volume** | The first file changes from C-002 to C-001 | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.3 | Open **R-026** | The report where someone shared sensitive details | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.4 | Split a report out of a file with a reason, then undo | Files 9 → 10 and back; both in the log | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.5 | Merge two files, then undo | As above | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.6 | **Review warning**, follow a citation, edit, **Approve locally** | Nothing is sent; the approval is recorded | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.7 | **More**, **AI review**, **Ask Gemini** | Suggestions with quotes that are in the reports; nothing merges on its own | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.8 | **More**, **Threats and defences** | Six headings, each with what is and is not defended | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.9 | **Add**, upload `response/tidewater-reports.json` | 12 reports, 6 files: bank-details report Immediate; library 3 Priority; canteen 5 Routine; two parking emails apart; one chat message | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.10 | Upload `response/tidewater-reports-plain.txt` | 12 reports in 12 files: bare text has nothing to group on | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.11 | Upload `response/odd-inputs.json` | Review lists three problems. Open two valid reports and check the markup is literal text | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.12 | Upload `response/tidewater-reports.pdf` | 12 reports, one per paragraph, as in 4.10 | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.13 | **Open cases**: switch back to Northbridge | The built-in case is untouched | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |
| 4.14 | Type "roshan" in a report | The photo and the player open and can be closed. Avoid in a real demo | Not run: /response/ returns 404 on the live site since the 17:29 deploy (Registry is the only desk) |

## 5. Across the site
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 5.1 | Turn Wi-Fi off after loading, use any rule-based step | It still works; anything that needs the model or a link says it could not be reached | Pass 12 Dec 17:30 (Registry, offline: **Add 10 copies** worked, Records 24 to 34; PDF import said "The PDF reader is unavailable. Please retry or paste the text." Model buttons not tried offline) |
| 5.2 | Press a model button twice quickly | No double charge of the model; a clear message if it is busy | Not run: out of time, and it would spend model calls |
| 5.3 | Present from the screen you will use on the day | Nothing overlaps; the answer is readable from the back of a room | Needs a person |
| 5.4 | Tab through one desk with the keyboard | Focus is visible; the main action is reachable | Different: on the Registry workspace the first 11 Tab stops (ECHO, Summary, Records, Open cases, New case, Tutorial, Reset case, Trace, the two claim buttons, Fan out copies) all showed an outline; the 12th showed none; I stopped before reaching **Add 10 copies** |

## 6. Against the judging tables (participant guide)
Tick each when you have shown it working, not when you have described it.

**Intelligence Evolved (Registry):** working demo (1.1 to 1.7) · names the stage, user and problem · one measured result · sources tracked, reliability graded, audit trail (1.5, 1.8) · no real personal data.

**No Time to Lie (Check):** runs on the judges' own article, image or clip (3.5 to 3.8) · shows evidence, sources and confidence (3.3, 3.9) · tested on real and fake examples with a number (3.12) · limits and misuse (3.12) · one named user (the press officer).

**From Manchester with Love (Response):** NCSC problem in one sentence with the demo running · handles odd inputs (4.10, 4.11) · threats and defences (4.8) · AI judgement open to challenge (4.7, 4.4) · honest limits (the blind test: 0 of 35 wrong merges, 36 of 71 missed).

**All three:** three minutes including questions; one number and one limit each.

## 7. Still untested by anyone
- Any desk used by someone outside the team, with a timer.
- Clips in Check, on real data.
- Printing, on a real printer or to PDF.
