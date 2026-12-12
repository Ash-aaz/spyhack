# ECHO: submission pack for SpyHack 2026

We are submitting one solution, ECHO, to three challenges. ECHO is one website with three desks, and each desk answers one challenge, which the organisers allow as long as the solution covers each challenge, although they warned that judging depends on how it is presented for that challenge. So each challenge has its own submission text and its own pitch, and each pitch opens on its own desk.

| Challenge | Desk | Address | File |
| --- | --- | --- | --- |
| From Manchester with Love (main, NCSC problem AI3) | Response | https://spyhack-liart.vercel.app/response/ | [from-manchester-with-love.md](from-manchester-with-love.md) |
| No Time to Lie | Check | https://spyhack-liart.vercel.app/check/ | [no-time-to-lie.md](no-time-to-lie.md) |
| Intelligence Evolved | Registry | https://spyhack-liart.vercel.app/registry/ | [intelligence-evolved.md](intelligence-evolved.md) |

**Live site:** https://spyhack-liart.vercel.app/ (the cover is at `/`). The plain-language account of every desk, with the dry runs these scripts follow, is in [`larp.md`](../../larp.md). The one-page timing test for Intelligence Evolved is in [human-timing-test.md](human-timing-test.md).

## Repo layout

- `app/` is Registry, `check/` is Check and `response/` is Response, each a Vite app of its own.
- `home/` is the cover page and `tutorial/` holds the guided exercise shared by the desks.
- `api/model.js` is the one server function, which holds the Gemini key and reads links and PDFs.
- `test/` has the invented test documents for each desk and the full test in `test/COMPLETE-TEST.md`.
- `docs/` has the evaluations (`docs/evaluation/`), these scripts and the older pitch notes.

## Run it locally

From the repository root, run `npm run build && npm run preview` and open http://127.0.0.1:4173/. The local preview serves the built pages only and not the server function, so anything that uses the model or reads a link or a PDF works on the live site and not in the local preview, while the written rules and the built-in examples work in both.

## How we used AI

AI coding agents wrote the code, directed by the three of us, and reviewed each other's work on pull requests, so we can explain every design decision but we didn't type most of the code ourselves. Inside the product, written rules do the marking and show the words they matched. A Google Gemini model is used only when someone presses a button, to read an image or a clip in Check, to judge whether named sources appear in news headlines and Wikipedia in Check, and to suggest claims and links in Registry and Response, and Registry also has an optional Ask the analyst chat whose answers are checked against the records. Whatever the model returns is marked as the model's and counts for nothing until a person accepts it. Links and PDFs are read by our own server and not by the model, since when we let the model open a link itself it returned article text it had made up. The key is on a free plan, so a call can fail, and the desk then says so and carries on with its rules.

## Safe data

All built-in data and every file in `test/` is invented and labelled as a fictional exercise. No real personal data is used anywhere, and the new-case screen tells users to load only synthetic or public data.

## Checklist for the person submitting

- [ ] Open https://spyhack-liart.vercel.app/ and each of `/registry/`, `/check/` and `/response/` on the submission laptop and on a phone, and check each one loads.
- [ ] Check the GitHub repository link opens for someone who isn't signed in.
- [ ] On the submission form, select **From Manchester with Love**, **No Time to Lie** and **Intelligence Evolved**, pasting the matching submission text from each challenge file.
- [ ] Bring the laptop and its charger, and a phone with a hotspot in case the venue Wi-Fi drops.
- [ ] Have `test/check/fictional-post.png`, `test/check/college-car-park-notice.pdf`, `test/check/01-named-sources.txt`, `test/registry/marlow-footbridge.json` and `test/response/tidewater-reports.json` in a folder on the desktop.
- [ ] Before each slot, set the laptop to the desk for that challenge, with the example already loaded as the pitch's first row says, at full screen in Chrome.
- [ ] Connect to Wi-Fi before the slot, because the site is hosted and the model, link and PDF features are online.
- [ ] Each presenter knows their lines (A, B, C) and the "If something breaks" lines for that desk.
- [ ] Nobody types "roshan" into Response, since it opens an inside-joke photo and video player.
- [ ] If the timing test in [human-timing-test.md](human-timing-test.md) has been run, fill in its table and use only the sentence it gives.
