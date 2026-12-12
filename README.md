# ECHO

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
| `/response/` | `response/` (or `triage/` until moved) | ECHO Response |

Each folder is a self-contained Vite app with its own dependencies. Nothing is imported across folders. Vercel: one project, Root Directory = repository root.
