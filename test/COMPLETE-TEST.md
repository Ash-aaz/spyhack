# ECHO complete test

**This checklist was cut down after SpyHack ended.** The Check and Response desks were removed from the repository, so their steps (sections 3 and 4) were removed here too, and the counts below still describe the full run of the day. The complete checklist is in the `official-submission` commit.

## Run of 12 December, 17:14 to 17:32 GMT, live site at commit 3095340

Run in headless Chrome (puppeteer, 1280x720), localStorage cleared before each section. The run started against commit 5b8629d (three desks). At about 17:29, part-way through, the site was redeployed at 3095340 ("Registry is the only desk"): from then on `/check/` and `/response/` returned 404, so sections 3 and 4 could not be run. Sections 0 to 2 were run before the deploy (0.1 to 0.3 on three desks); 2.6, 5.1 and 5.4 were run on 3095340.

**Counts (53 steps):** 21 pass, 0 fail, 1 different, 30 not run, 1 needs a person.

**FAIL:** none.

**Different:**
- 5.4. Did: tabbed 12 times from the top of `/registry/?view=desk`. Expected: focus visible and the main action reachable. Saw: an outline on the first 11 stops (header buttons, Trace, the two claim buttons, Fan out copies); the 12th stop had no visible outline; I did not tab far enough to reach **Add 10 copies**.

**Not run:** 3.1 to 3.15 and 4.1 to 4.14 (desks removed from the live site at 17:29); 5.2 (out of time; would spend model calls).

**Model calls:** 1 (2.6, Registry new case with Ask Gemini ticked: two suggested claims came back, marked as Gemini's, with quoted records).

Printing was not tried. 3.8 (clip) was not reached.

One pass through everything the site does, using the documents in this folder. Allow 25 minutes for one person, or 10 with three people taking a desk each. Site: https://spyhack-liart.vercel.app/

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

**All three:** three minutes including questions; one number and one limit each.

## 7. Still untested by anyone
- Any desk used by someone outside the team, with a timer.
- Printing, on a real printer or to PDF.
