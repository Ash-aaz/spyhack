// Build a portable Registry desk from the same Vite config as the site. Leave dist/ untouched.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = new URL('../', import.meta.url)
const result = await build({
  root: fileURLToPath(root),
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    license: { fileName: 'licenses.json' },
  },
})

const output = [result].flat().flatMap(bundle => bundle.output)
function single(matches, name) {
  assert.equal(matches.length, 1, 'Offline Registry requires exactly one ' + name)
  return matches[0]
}

const entry = single(output.filter(file => file.type === 'chunk'), 'JavaScript chunk')
const style = single(output.filter(file => file.fileName.endsWith('.css')), 'stylesheet')
const page = single(output.filter(file => file.fileName === 'index.html'), 'entry page')
const licenses = single(output.filter(file => file.fileName === 'licenses.json'), 'licence manifest')
assert.equal(output.length, 4, 'The build produced an extra asset. Embed it before distributing the offline copy.')
assert(entry.isEntry && !entry.imports.length && !entry.dynamicImports.length, 'The offline script must have no imports')

const css = style.source.toString()
assert(!/@import\b|<\/style/i.test(css), 'Unexpected stylesheet import or closing tag')
for (const [, url] of css.matchAll(/\burl\(\s*["']?([^"')\s]+)/gi)) {
  assert(/^(data:|#)/i.test(url), 'Unexpected external stylesheet resource ' + url.slice(0, 100))
}

// The compiler runtime points to the same React repository MIT notice but omits it from its npm package.
const notices = JSON.parse(licenses.source.toString())
const runtime = notices.find(n => n.name === 'react-compiler-runtime')
if (runtime?.identifier === 'MIT' && !runtime.text) {
  runtime.text = notices.find(n => n.name === 'react' && n.identifier === 'MIT')?.text
}
// Vite only lists packages in JavaScript chunks. Tailwind also contributes distributed CSS.
if (!notices.some(n => n.name === 'tailwindcss')) {
  const packageURL = new URL('node_modules/tailwindcss/package.json', root)
  const { name, version, license } = JSON.parse(await readFile(packageURL, 'utf8'))
  notices.push({ name, version, identifier: license, text: await readFile(new URL('LICENSE', packageURL), 'utf8') })
}
for (const notice of notices) assert(notice.text, 'Missing licence text for ' + notice.name)
const metadata = JSON.stringify(notices, null, 2).replaceAll('<', '\\u003c')

// HTML parsing normalises newlines. Hash the exact text the browser will execute.
const code = entry.code.replace(/\r\n?/g, '\n').replace(/<\/script/gi, tag => '<\\/' + tag.slice(2))
const hash = createHash('sha256').update(code).digest('base64')
const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'`
const html = page.source.toString()
  .replace(/<meta charset="UTF-8"\s*\/>/i, tag => tag + '\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/i, (_, src) => {
    assert.equal(src, './' + entry.fileName)
    return '<script type="module">' + code + '</script>'
  })
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/i, (_, href) => {
    assert.equal(href, './' + style.fileName)
    return '<style>' + css + '</style>'
  })
  .replace('</body>', () => '<script type="application/json" id="third-party-licenses">' + metadata + '</script>\n  </body>')
assert(html.includes(policy) && html.includes(code) && html.includes(css) && html.includes(metadata),
  'The HTML entry changed. Check that the policy, code, styles and notices are all embedded.')

const folder = new URL('offline/', root)
await mkdir(folder, { recursive: true })
await writeFile(new URL('ECHO-Registry.html', folder), html, 'utf8')
console.log('Built offline/ECHO-Registry.html (' + Buffer.byteLength(html) + ' bytes, ' + notices.length + ' notices)')
