# ECHO: submission pack for SpyHack 2026

We are submitting one solution, ECHO, to three challenges, and ECHO is now one desk, Registry. At 17:30 we decided to take Check and Response off the site, so Registry is entered in all three challenges. The organisers allow one solution in several challenges but warned that judging depends on how it is presented for each one, so each challenge has its own submission text and its own pitch, and each pitch presents Registry for that challenge. The code for Check and Response is still in the repo, but it isn't built or served.

| Challenge | Desk | Address | File |
| --- | --- | --- | --- |
| From Manchester with Love (main, NCSC problem AI3) | Registry | https://spyhack-liart.vercel.app/registry/ | [from-manchester-with-love.md](from-manchester-with-love.md) |
| No Time to Lie | Registry | https://spyhack-liart.vercel.app/registry/ | [no-time-to-lie.md](no-time-to-lie.md) |
| Intelligence Evolved | Registry | https://spyhack-liart.vercel.app/registry/ | [intelligence-evolved.md](intelligence-evolved.md) |

**Live site:** https://spyhack-liart.vercel.app/ (the cover is at `/`). The plain-language account of Registry, with the dry run these scripts follow, is in [`larp.md`](../../larp.md). The one-page timing test for Intelligence Evolved is in [human-timing-test.md](human-timing-test.md).

## Repo layout

- `app/` is Registry, the only desk that is built and served. `check/` and `response/` hold the code for Check and Response, which are no longer part of the submission.
- `home/` is the cover page and `tutorial/` holds the guided exercise.
- `api/model.js` is the one server function, which holds the Gemini key and reads links and PDFs.
- `test/` has the invented test documents and the full test in `test/COMPLETE-TEST.md`, where only the Registry sections apply to the live site.
- `docs/` has the evaluations (`docs/evaluation/`), these scripts and the older pitch notes.

## Run it locally

From the repository root, run `npm run build && npm run preview` and open http://127.0.0.1:4173/. The local preview serves the built pages only and not the server function, so anything that uses the model or reads a link or a PDF works on the live site and not in the local preview, while the written rules and the built-in examples work in both.

## How we used AI

AI coding agents wrote the code, directed by the three of us, and reviewed each other's work on pull requests, so we can explain every design decision but we didn't type most of the code ourselves. Inside Registry, written rules find the links between reports and show the words each link rests on, and similar wording alone is only shown as a possible link. A Google Gemini model is used only when someone presses **Ask Gemini** or **Ask the analyst**, its suggestions quote the records, and they count for nothing until the analyst accepts them. Links and PDFs are read by our own server and not by the model, since when we let the model open a link itself it returned article text it had made up. The key is on a free plan, so a call can fail, and the rules still run.

## Safe data

All built-in data and every file in `test/` is invented and labelled as a fictional exercise. No real personal data is used anywhere, and the new-case screen tells users to load only synthetic or public data.

## Checklist for the person submitting

- [ ] Open https://spyhack-liart.vercel.app/ and `/registry/` on the submission laptop and on a phone, and check both load.
- [ ] Check the GitHub repository link opens for someone who isn't signed in.
- [ ] On the submission form, select **From Manchester with Love**, **No Time to Lie** and **Intelligence Evolved**, pasting the matching submission text from each challenge file.
- [ ] Bring the laptop and its charger, and a phone with a hotspot in case the venue Wi-Fi drops.
- [ ] Have `test/registry/marlow-footbridge.json`, `test/registry/saltmarsh-boathouse.csv`, `test/registry/brindle-market.pdf` and `test/registry/brindle-market-paste.txt` in a folder on the desktop.
- [ ] Before each slot, open Registry on the summary at full screen in Chrome, and press **Reset case** in the full desk if it was used in a rehearsal.
- [ ] Connect to Wi-Fi before the slot, because the site is hosted and the model, link and PDF features are online.
- [ ] Each presenter knows their lines (A, B, C) for each of the three pitches and the "If something breaks" lines.
- [ ] If the timing test in [human-timing-test.md](human-timing-test.md) has been run, fill in its table and use only the sentence it gives.
