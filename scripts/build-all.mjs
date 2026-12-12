// Builds every desk that exists and assembles one static site in dist/.
//   /           home/    cover page
//   /registry/  app/     ECHO Registry
//   /check/     check/   ECHO Check
//   /response/  response/  ECHO Response
// A desk folder that is not in the checkout yet is skipped, and the cover page says so.
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
// The staff-report desk is called Response. Its folder may be `response/` or, until it is moved, `triage/`.
const DESKS = [
  { dir: 'app', path: 'registry' },
  { dir: 'check', path: 'check' },
  { dir: ['response', 'triage'].find((d) => existsSync(join(root, d, 'package.json'))) ?? 'response', path: 'response' },
]
const testOnly = process.argv.includes('--test-only')
const has = (dir) => existsSync(join(root, dir, 'package.json'))
const run = (dir, cmd, env = {}) => {
  console.log(`\n[${dir}] ${cmd}`)
  execSync(cmd, { cwd: join(root, dir), stdio: 'inherit', env: { ...process.env, ...env } })
}
// A clean, locked install on the build server; reuse node_modules on a developer machine.
const install = (dir) => {
  const locked = existsSync(join(root, dir, 'package-lock.json'))
  const fresh = process.env.CI || !existsSync(join(root, dir, 'node_modules'))
  run(dir, locked && fresh ? 'npm ci' : 'npm install --no-audit --no-fund')
}

const present = DESKS.filter((d) => has(d.dir))
const missing = DESKS.filter((d) => !has(d.dir))
// The cover and every desk must agree on the links available in a partial build.
const site = { VITE_DESKS: present.map(d => d.path).join(',') }

if (testOnly) {
  for (const d of present) {
    install(d.dir)
    run(d.dir, 'npm test')
  }
  process.exit(0)
}

const out = join(root, 'dist')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

install('home')
run('home', 'npm run build', site)
cpSync(join(root, 'home', 'dist'), out, { recursive: true })

for (const d of present) {
  install(d.dir)
  run(d.dir, 'npm run build', site)
  cpSync(join(root, d.dir, 'dist'), join(out, d.path), { recursive: true })
}

console.log(`\nAssembled dist/ with: / ${present.map((d) => `/${d.path}/`).join(' ')}`)
if (missing.length) console.log(`Not in this checkout, skipped: ${missing.map((d) => d.dir).join(', ')}`)
