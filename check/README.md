# ECHO Check

ECHO Check reads how a pasted report is sourced, which means it shows who the report names for each of its claims and what kind of source each one is, along with the words each mark rests on. It never says "fake" or "true", since a report that is repeated many times still only counts once if every copy leads back to the same origin.

**The user.** A duty press officer who has minutes to decide whether to repeat, rebut or hold a story.

## Method, in five lines

1. Split the text into sentences (abbreviations, initials, decimals, quotes, headlines); a declarative sentence of 5 or more words is a claim.
2. Classify each claim's attribution with closed, visible rules: first-hand named, second-hand named (relays an outlet, URL, "RT @"), anonymous, or none; continuing quotes and "she said" inherit the previous named speaker.
3. Flag cautions: hedging, urgency, self-confirmation, circular references between filed reports, no date, no byline.
4. Across filed reports, trace explicit references (address, named source, repost); shared wording of 6+ words is only a possible link and never merges two reports.
5. Standing for each report on its own (independence counts are shown across all included reports): Corroborated in the text (2+ independent named first-hand sources, where people from one organisation count as one), Single named source, Relayed only, Anonymous only, Unsourced, each with a handling line.

The rules are deterministic TypeScript in `src/engine/` and run in the browser, and pasted text read by the rules alone never leaves it. Links, images and clips are read by Google's Gemini model through the site's `/api/model` endpoint, and the analyst can ask the same model to search the web for a report's named sources; its output is shown as a suggestion and never changes the rule-based marks. Set `VITE_API_BASE` to point a local build at a deployed endpoint. The analyst can re-mark any sentence, exclude a report and set confidence; every action is a dated, initialled line in the analyst log with Undo, kept in `localStorage` under `echo-check-v1`.

## Run

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # vitest: splitter, attribution classes, cautions, independence, standing, odd input, log
npm run build      # static site in dist/, base './'
npx oxlint
```

## Evaluate

```sh
npm run evaluate   # needs Node 22.18 or later (runs the TypeScript directly)
```

Runs the engine on every entry of `corpus/corpus.json`, maps Corroborated and Single named source to "passes" and the other three standings to "flagged", prints the confusion table and every miss, and writes `src/evaluation.json`, which the Limits tab reads. Rules are not tuned to corpus entries.

## Limits

- Reads the words on the page, not truth, images, audio or video. For a picture or clip, paste the caption and claimed context.
- False positives: honest breaking news and whistleblowing rely on unnamed sources.
- Evasion: invented named sources, forged document references and claims laundered through real outlets read as well sourced. Naming a source is not the same as the source existing; the tool flags what to verify and verifies nothing.
- Bias: English-language attribution conventions; wire-style copy scores better than community or non-Western styles; other languages read as unsourced.
- Free speech: a reading for a person, never a filter or an automatic label.
