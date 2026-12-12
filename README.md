# ECHO

See [our SpyHack challenges, prizes and judging criteria](docs/tracks.md).

FICTIONAL EXERCISE. SpyHack 2026. One site, three desks: **Response**, **Registry**, **Check**. Start with [`larp.md`](larp.md) for the short version and [`docs/pitch-notes.md`](docs/pitch-notes.md) for the demo scripts.

```sh
npm run build     # builds every desk folder and assembles dist/
npm run preview   # serves dist/ on http://127.0.0.1:4173/
npm test          # runs each desk's tests
```

| Path | Folder | Desk |
| --- | --- | --- |
| `/` | `home/` | Cover page |
| `/registry/` | `app/` | ECHO Registry |
| `/check/` | `check/` | ECHO Check |
| `/response/` | `response/` | ECHO Response |

Read [the guided walkthrough](docs/Walkthrough.md) for sample data, expected decisions, limitations and the combined browser check. Append `?demo=1` to any desk URL to start its tutorial.

Each desk builds with Vite and its own dependencies. The desks share tutorial styles and navigation from `tutorial/`. The cover loads the supplied staff photos on demand. The Vercel project uses the repository root.
