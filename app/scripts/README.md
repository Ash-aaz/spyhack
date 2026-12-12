# Registry browser rehearsal

From `app/`, use Node 22 or newer and an existing installation of Playwright with Chromium.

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

The script serves one snapshot of `dist/` on a temporary loopback port. It runs the Northbridge case in fresh browser contexts at 1280×720 and 1440×900. Both runs must print `PASS`. A failed assertion, browser error or external page request makes the command fail.

The checks cover the copy stack, possible links, exclusion and restoration, the unchanged approved brief after ten copies, the E-025 reveal without scrolling, linked records, approval after reload, undo and reset. They also check manual evidence decisions, a pre-review saved record, excluded analyst citations in print, and unsaved text across tab and confidence changes.

The 1280×720 run uses the combined site's `/registry/` path. The 1440×900 run uses the standalone root. If the root build set `VITE_DESKS` for a partial site, supply the same comma-separated value when running this script. The checks measure the scripted case only. Human reading speed and real-world detection accuracy remain unmeasured.
