// Build the cover and the desks present in this checkout as a single static site.
import { execSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const cover = { dir: 'home', path: '' }
// 12 December, 17:30: the team decided to submit Registry alone. Check and Response are no longer
// built or served. Their code stays in check/ and response/ and can be put back by adding the two
// lines below to this list.
//   { dir: 'check', path: 'check' },
//   { dir: 'response', path: 'response' },
const DESKS = [
  { dir: 'app', path: 'registry' },
]
const testOnly = process.argv.includes('--test-only')
const present = DESKS.filter(({ dir }) => existsSync(join(root, dir, 'package.json')))
const missing = DESKS.filter(desk => !present.includes(desk))
const run = (dir, cmd, env = {}) => {
  console.log(`\n[${dir}] ${cmd}`)
  execSync(cmd, { cwd: join(root, dir), stdio: 'inherit', env: { ...process.env, ...env } })
}
// Repeated local builds should never rewrite a desk's lockfile.
const install = (dir) => {
  const locked = existsSync(join(root, dir, 'package-lock.json'))
  const fresh = process.env.CI || !existsSync(join(root, dir, 'node_modules'))
  run(dir, locked && fresh ? 'npm ci' : 'npm install --no-save --no-audit --no-fund')
}

if (testOnly) {
  for (const { dir } of present) {
    install(dir)
    run(dir, 'npm test')
  }
  process.exit(0)
}

// All pages receive the same list of available desk links.
const site = { VITE_DESKS: present.map(d => d.path).join(',') }
const out = join(root, 'dist')
rmSync(out, { recursive: true, force: true })
for (const { dir, path } of [cover, ...present]) {
  install(dir)
  run(dir, 'npm run build', site)
  cpSync(join(root, dir, 'dist'), join(out, path), { recursive: true })
}

console.log(`\nAssembled dist/ with: / ${present.map((d) => `/${d.path}/`).join(' ')}`)
if (missing.length) console.log(`Not in this checkout, skipped: ${missing.map((d) => d.dir).join(', ')}`)
