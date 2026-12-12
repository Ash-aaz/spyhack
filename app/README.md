# ECHO registry

FICTIONAL EXERCISE. An analyst traces a claim to its origins, challenges the evidence and issues a revised brief.

```sh
npm install
npm test        # engine tests against a separate answer key
npm run dev     # http://localhost:5173
npm run build   # static site in dist/, no server or network needed
```

- `src/case/` the Northbridge case (local JSON), presets and the test-only answer key
- `src/engine/` reference extraction, wording comparison, assessment, template brief. Pure functions, no network, no model.
- `src/state/` the analyst log. Everything on screen is derived from the case plus the log, so every action can be undone.
- `src/components/` inbox, trace, item, brief, findings, analyst log

Design rules: `../docs/design_guide.md`.
