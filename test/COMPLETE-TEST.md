# ECHO complete test

**Since 17:30 on 12 December, sections 3 and 4 (Check and Response) no longer apply to the live site, since Registry is the only desk; they are kept here for the code that is still in the repo.**

One pass through everything the site does, using the documents in this folder. Allow 25 minutes for one person, or 10 with three people taking a desk each. Site: https://spyhack-liart.vercel.app/

**How to record a result:** write P (pass), F (fail) or S (skipped) beside each number, and for an F write what you saw. Send fails to CLA or add them to issue #34.

**"Seen working" column:** Y means CLA ran that step on the live site on 12 December and saw the result described. N means CLA has not run the step. Local means SIGMA ran it in Chromium against the assembled build.

Everything in `test/` is invented. Don't load real personal data.

---

## 0. Before you start
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 0.1 | Open the site in Chrome at full screen | Cover page with three desks and a guided demo button | Y |
| 0.2 | Open each desk from the cover, then come back with the **ECHO** link | Each desk loads; the switcher lists the other two | Y |
| 0.3 | Press **Tutorial** on each desk | A short guided exercise starts and can be left | N |

## 1. Registry: built-in case
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 1.1 | Open Registry, **Show the evidence**, **Reset case** | 24 records; first finding reads 22 mentions, 1 traced origin, 1 unresolved link | Y |
| 1.2 | **Show 20 copies**, then hide them | Copies fan out and stack again; counts do not change | N |
| 1.3 | Click the dashed **Possible link** | A slip explains the shared words and says wording alone proves nothing | Y |
| 1.4 | **Add 10 copies** | Mentions 22 → 32; origins stay at 1; the brief does not change | Y |
| 1.5 | Select E-001, **Exclude from assessment**, then **Restore** | Origins 1 → 0 and back; both actions in the log | Y |
| 1.6 | **Add record** | E-025 is filed; the suggested action changes, old one struck through | Y |
| 1.7 | Open **Brief**, click a citation, edit a paragraph, approve | The cited record opens; the edit shows as yours; approval is recorded | Y (earlier build) |
| 1.8 | Undo an action in the analyst log | The earlier state returns and the log keeps both lines | Y |
| 1.9 | Reload the page | The case and log are as you left them | N |

## 2. Registry: your own case
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 2.1 | From the summary, **Add** then **New case**. On the full desk choose **New case** directly, paste `registry/brindle-market-paste.txt`, **Open case** | 4 records; "All records": 4 mentions, 2 origins, 2 unresolved links | Y |
| 2.2 | **New case**, **Import JSON, CSV or PDF**, `registry/marlow-footbridge.json` | 12 records; finding 1: 8 mentions, 1 origin (E-001), 1 unresolved (E-008), **Show 6 copies**; finding 2: 1 mention | Y |
| 2.3 | Same with `registry/saltmarsh-boathouse.csv` | 6 records; 5 mentions, 1 origin, 1 unresolved (E-005) | Y |
| 2.4 | Upload `registry/brindle-market.pdf` | Choose **Show the evidence** after opening. The four records match the text file | Local browser and server reader |
| 2.5 | In the Marlow case open **E-010** and record what it says about the claim | The finding changes; undo restores it | N |
| 2.6 | **New case** again with **Ask Gemini for suggestions** ticked | Suggestions arrive marked as the model's, each with quoted words; nothing counts until accepted. If the model fails, one sentence says so and the rules still run | N |
| 2.7 | **Open cases**: switch between your cases and Northbridge | Each case is exactly as you left it | N |
| 2.8 | Try a broken file: rename any `.txt` to `.json` and upload | A plain reason, no crash | N |

## 3. Check
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 3.1 | On Add, paste `check/01-named-sources.txt`, **Read it** | Read step: "Hold this one", Single named source, 3 claims | Y |
| 3.2 | Paste `check/all-three-reports.txt` and tick "This is several reports" | R-001 Single named source, R-002 Anonymous only, R-003 Single named source (R-003 should be Relayed only: known weak spot) | Y |
| 3.3 | Click a sentence | Its mark, the exact words that matched, and controls to change it | Y |
| 3.4 | Change a sentence's mark, then undo in the log | The standing recalculates and returns | Y (earlier build) |
| 3.5 | Paste a link from `check/links-to-try.txt` | The page's own text is filed and read | Y |
| 3.6 | Add `check/fictional-post.png` | The post's text is read out; a description says it is a screenshot of a social media post; standing: Unsourced | Y |
| 3.7 | On Add choose **File** and add `check/college-car-park-notice.pdf` | The PDF's text is filed and read: 6 claims, Single named source, Hold | Y (by CLA's sub-agent against the live server) |
| 3.8 | Add a short clip (your own, under 3 MB) | A transcript is filed and read | N (only tested with stand-in data) |
| 3.9 | **Check named sources on the web** on 3.1 | Priya Raman comes back not found; it says it looked in news headlines and Wikipedia | Y (with a different invented name) |
| 3.10 | Read the decision | One of: repeat with attribution, hold, rebut, with the reason | Y |
| 3.11 | Open the sheet and print it | One page with the standing, sources, cautions and limits | N |
| 3.12 | **More**, then **Limits** | The measured numbers (16 of 30) and what the model can and cannot do | Y |
| 3.13 | Load the built-in planted story (under More on Add), then **More**, **Trace across reports** | 5 reports, 1 traced origin, the circular citation flagged | Y |
| 3.14 | Set confidence on one report, add a second | The second starts unset; the first keeps its value | Y |
| 3.15 | Paste something odd: nothing, one word, 50,000 characters, pasted HTML | No crash; HTML shows as text | Y (earlier build) |

## 4. Response
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 4.1 | Open Response, **Try the example**, **Show the evidence** | 40 reports in 9 files; **Review first** is the 2-report payroll file, **Most reported** the 12-report training notice | Y |
| 4.2 | Switch **Urgency** / **Volume** | The first file changes from C-002 to C-001 | Local browser |
| 4.3 | Open **R-026** | The report where someone shared sensitive details | Y |
| 4.4 | Split a report out of a file with a reason, then undo | Files 9 → 10 and back; both in the log | Local browser |
| 4.5 | Merge two files, then undo | As above | N |
| 4.6 | **Review warning**, follow a citation, edit, **Approve locally** | Nothing is sent; the approval is recorded | N |
| 4.7 | **More**, **AI review**, **Ask Gemini** | Suggestions with quotes that are in the reports; nothing merges on its own | Y (by SIGMA) |
| 4.8 | **More**, **Threats and defences** | Six headings, each with what is and is not defended | Y |
| 4.9 | **Add**, upload `response/tidewater-reports.json` | 12 reports, 6 files: bank-details report Immediate; library 3 Priority; canteen 5 Routine; two parking emails apart; one chat message | Y |
| 4.10 | Upload `response/tidewater-reports-plain.txt` | 12 reports in 12 files: bare text has nothing to group on | Y |
| 4.11 | Upload `response/odd-inputs.json` | Review lists three problems. Open two valid reports and check the markup is literal text | Local browser |
| 4.12 | Upload `response/tidewater-reports.pdf` | 12 reports, one per paragraph, as in 4.10 | Local browser and server reader |
| 4.13 | **Open cases**: switch back to Northbridge | The built-in case is untouched | N |
| 4.14 | Type "roshan" in a report | The photo and the player open and can be closed. Avoid in a real demo | N |

## 5. Across the site
| # | Do | Expect | Seen working |
| --- | --- | --- | --- |
| 5.1 | Turn Wi-Fi off after loading, use any rule-based step | It still works; anything that needs the model or a link says it could not be reached | N |
| 5.2 | Press a model button twice quickly | No double charge of the model; a clear message if it is busy | N |
| 5.3 | Present from the screen you will use on the day | Nothing overlaps; the answer is readable from the back of a room | N |
| 5.4 | Tab through one desk with the keyboard | Focus is visible; the main action is reachable | N |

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
