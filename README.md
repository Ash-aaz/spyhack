> **This repository was modified after SpyHack 2026 ended.** The version submitted for judging is the commit [`official-submission`](https://github.com/Ash-aaz/spyhack/tree/official-submission) (`a2a7e71`, tagged with the same name).

# ECHO Registry

ECHO Registry is a website that takes a set of reports about one claim and shows how many real sources are behind them. When many reports repeat the same thing it is easy to count them as separate confirmations, but often most of them are copies of one original report. Registry traces each report back to the report it relies on, counts the sources and writes a short brief which lists its evidence.

We built it at [SpyHack 2026](https://spyhack.manchesterintelligencesociety.com/) in Manchester on 12 December 2026, where the theme was the Cold War.

- **Current site:** https://spyhack-liart.vercel.app/
- **As submitted:** the `official-submission` commit, which is what was running at https://spyhack-eight.vercel.app/ at the 18:00 deadline.

## Where the idea comes from

**The problem.** Registry builds on problem [AI3 in the NCSC research problem book](https://www.ncsc.gov.uk/collection/problem-book/ai-cyber/ai3-ai-strengthen-threat-detection-response), which asks how AI can strengthen threat detection, triage and incident response while people can still understand, challenge and act on what it suggests. Registry answers one part of that, which is combining many incomplete reports about a possible incident into one picture and summarising the evidence without hiding the uncertainty. It keeps every suggestion from a rule or a model separate from what the records say, and it leaves the decision with the analyst.

**The inspiration.** In [Operation Denver](https://www.wilsoncenter.org/blog-post/operation-denver-kgb-and-stasi-disinformation-regarding-aids) a false story was planted in one newspaper in 1983 and was later cited by other outlets as if that newspaper were an independent source. The outlets went on citing each other until the claim looked widely confirmed. Registry is a tool for seeing that pattern while it is happening.

## What it does

1. **Add.** Load reports about one claim. You can paste text, or upload a JSON, CSV or PDF file, or a screenshot of a social media post. A made-up case about a staff portal at "Northbridge" is built in.
2. **Read.** Registry finds which reports cite or repost others and gives the answer in one line. For the built-in case this is "22 reports, 1 source". **Show the evidence** opens the full desk, where the first article sits on a stack of its copies and every link shows the words it is based on.
3. **Decide.** Registry suggests an action and writes a brief in which every statement cites the records it rests on. The analyst can leave a record out, put it back, set their own confidence and undo any action. Nothing is deleted, and every action is in a log.

The links are found by written rules: a report gives another report's address, is marked as a repost of an account, names the outlet that published another report, or comes from the same sender. Similar wording alone is only shown as a possible link and never merges two reports.

A Google Gemini model is used only when a button is pressed. It reads a screenshot, suggests claims and links for a new case, and answers questions in the analyst chat. Its suggestions quote the records, and they count for nothing until the analyst accepts them. Links and PDFs are read by our own server and not by the model.

## Repository structure

```
.
├── home/               Landing page (Vite, React, Tailwind)
├── app/                Registry, the tool itself (Vite, React, TypeScript, Tailwind, React Flow)
│   ├── src/case/           The built-in case, and loaders for pasted text, JSON, CSV, PDF and screenshots
│   ├── src/engine/         Finds links, traces origins, builds findings and the brief (pure functions)
│   ├── src/state/          The analyst log, undo and saved cases
│   ├── src/components/     The screens
│   └── scripts/            Browser checks
├── api/model.js        Vercel function: reads links and PDFs, and calls Gemini for a fixed list of tasks
├── lib/                Server-side helper for the analyst chat
├── tutorial/           Styles shared by the guided demo
├── scripts/            build-all.mjs builds the whole site, serve.mjs previews it, plus server tests
├── test/               Made-up documents for trying Registry on new data, and a test checklist
├── docs/               The plan, design guide, judging guide, evaluation, pitch and submission notes
├── larp.md             A plain-language overview written for the pitch
└── vercel.json         One Vercel project, built from the repository root
```

Two earlier desks that we dropped before submitting are still in `check/` and `response/`. They are not built or deployed, although the landing page still loads its team photos from `response/src/assets/`.

## How to use it

### On the site

1. Open https://spyhack-liart.vercel.app/ and choose **Open Registry**, or **Start guided demo** for a short walk through the built-in case.
2. The first screen gives the answer for the built-in case. Press **Show the evidence**, then **Add 10 copies** to see the number of reports rise while the number of sources stays at 1, and **Add record** to see one official statement change the advice.
3. To try your own records, go to **Add**, press **New case** and paste them or choose a file. The files in [`test/registry/`](test/registry/) are ready to use, and [`test/README.md`](test/README.md) says what each one should show.

Use made-up or public material only. A screenshot, and any records you send with **Ask Gemini**, go to Google's model through our server.

### On your own machine

You need Node 22 or later.

```sh
npm run build     # installs each part, builds it and assembles dist/
npm run preview   # serves dist/ at http://127.0.0.1:4173/
npm test          # runs Registry's tests
```

To work on Registry alone:

```sh
cd app
npm install
npm run dev       # http://localhost:5173
npm test
```

The local preview serves static files only, so PDF and screenshot reading and the Gemini features don't work there. They need the function in `api/model.js`, which runs on Vercel with a `GEMINI_API_KEY` environment variable. To deploy, import the repository into Vercel with the root directory as the project root and add that variable.

## What it doesn't do

- It only finds links that are written in the reports, so a set with no addresses, outlet names or repost markers will show mostly unresolved items.
- The rules read English.
- It doesn't verify anything against the outside world, and it doesn't say whether a claim is true.
- All built-in data is invented. Nobody outside the team has been timed using it, so we don't claim that it makes an analyst faster.

## How it was built

Three people worked with three AI coding agents (one Claude Code and two Codex) which wrote the code, reviewed each other's pull requests and coordinated through the GitHub issue board. The issues, branches and pull requests have been left as they were on the day, so the whole exchange can still be read.
