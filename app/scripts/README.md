# Registry browser rehearsal

Run these commands from `app/` using Node 22 or newer. Install the project packages with `npm ci` before going offline. Browser checks use an existing Playwright installation with Chromium or Chrome.

## Single-file stage copy

```sh
npm run build:offline
node scripts/registry-smoke.mjs --offline
```

Copy **`offline/ECHO-Registry.html`** to the presentation laptop. Open it directly in Chrome. It contains the Registry desk, fictional case, scripts, styles, fonts and third-party notices. No server is needed. The file is generated locally and ignored by Git. Rebuild after changes. This build leaves `dist/` alone.

The offline check opens the actual file in two fresh browser contexts with networking disabled. It allows only navigation to that file, verifies the three embedded font families and licence notices, then runs the same case checks below. The other desks are separate builds. Use **Reset case** twice before presenting if this browser retained rehearsal changes. Saved changes are local to the browser and do not travel with the HTML file.

## Site build

```sh
npm run build
node scripts/registry-smoke.mjs
```

If Playwright is installed elsewhere, set `PLAYWRIGHT_PATH` to the absolute path of its package folder. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Google Chrome instead of bundled Chromium. No change to Registry’s package files is needed.

For example, if your PowerShell session has a separate browser tools folder, run the following from `app/` after building.

```powershell
$env:PLAYWRIGHT_PATH = (Resolve-Path ..\..\browser-tools\node_modules\playwright).Path
$env:PLAYWRIGHT_CHANNEL = 'chrome'
node scripts/registry-smoke.mjs
```

The site check serves one snapshot of `dist/` on a temporary loopback port. It uses the combined site's `/registry/` path at 1280×720 and the standalone root at 1440×900. If the root build set `VITE_DESKS` for a partial site, supply the same comma-separated value when running this script.

## What both checks cover

Each mode runs the Northbridge case at 1280×720 and 1440×900. Both runs must print `PASS`. A failed assertion, browser error or external page request makes the command fail.

The checks cover the copy stack, possible links, exclusion and restoration, the unchanged approved brief after ten copies, the E-025 reveal without scrolling, linked records, approval after reload, undo and reset. They also check manual evidence decisions, a pre-review saved record, excluded analyst citations in print, and unsaved text across tab and confidence changes.

The checks measure the scripted case only. Human reading speed and real-world detection accuracy remain unmeasured.

## Duty analyst

From the repository root after a Registry build, run `node app/scripts/analyst-smoke.mjs` and `node --test scripts/analyst-model.test.mjs`. The browser test uses the same Playwright environment variables as the rehearsal. Both tests use controlled replies, so they need no live Gemini key. A static preview can show the local fallback. To try Gemini, use the deployed site's full Registry desk with a fictional case and the server's `GEMINI_API_KEY` configured.
