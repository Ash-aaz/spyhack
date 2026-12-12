// Run after npm run build. See scripts/README.md for using a separate Playwright install.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('../dist/', import.meta.url))
assert(existsSync(join(root, 'index.html')), 'Build Registry with npm run build first')
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }

// Serve a single build to both viewports. Request paths only address entries in this map.
const files = new Map()
for (const entry of readdirSync(root, { withFileTypes: true, recursive: true })) {
  if (!entry.isFile()) continue
  const file = join(entry.parentPath, entry.name)
  files.set('/' + relative(root, file).split(sep).join('/'), readFileSync(file))
}
const server = createServer((req, res) => {
  const route = req.url.split('?')[0].replace(/^\/registry\//, '/')
  const path = route === '/' ? '/index.html' : route
  if (!files.has(path)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' })
  res.end(files.get(path))
})

// Playwright's isVisible() alone accepts elements clipped by a scrollable ancestor.
async function onScreen(locator, description) {
  await locator.waitFor({ state: 'visible' })
  const fraction = await locator.evaluate(element => new Promise(resolve => {
    // Allow the graph to finish fitting its nodes without scrolling them into view.
    let ratio = 0
    const done = () => {
      observer.disconnect()
      clearTimeout(timer)
      resolve(ratio)
    }
    const observer = new IntersectionObserver(([entry]) => {
      ratio = entry.intersectionRatio
      if (ratio >= 0.99) done()
    }, { threshold: 0.99 })
    const timer = setTimeout(done, 1500)
    observer.observe(element)
  }))
  assert(fraction >= 0.99, description + ' is clipped or requires scrolling')
}

async function exercise(page) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const tab = name => page.getByRole('tab', { name, exact: true }).click()
  const finding = n => page.getByRole('region', { name: 'Finding ' + n, exact: true })
  const action = page.getByRole('region', { name: 'Suggested action' })
  const graph = page.locator('.react-flow')
  const brief = page.getByRole('article', { name: 'Intelligence brief' })
  const approval = brief.getByRole('button', { name: 'Approve brief' })
  const selected = page.locator('button[aria-current="true"]')
  const inbox = page.locator('aside').filter({ has: page.getByRole('heading', { name: 'Inbox' }) })
  const checkCounts = async (first, second, total) => {
    assert.equal(await inbox.getByRole('listitem').count(), total, 'Inbox records')
    for (const [index, expected] of [first, second].entries()) {
      const counts = await finding(index + 1).locator('.text-count').evaluateAll(nodes => nodes.map(node => {
        const copy = node.cloneNode(true)
        copy.querySelector('.struck')?.remove()
        return Number(copy.textContent)
      }))
      assert.deepEqual(counts, expected, 'Finding ' + (index + 1) + ' mentions, traced origins and unresolved links')
    }
  }
  const checkSelected = async id => {
    assert.match(await selected.innerText(), new RegExp('^' + id + '\\b'))
    await onScreen(selected, id + ' in the inbox')
  }
  const paragraphs = async () => {
    const text = await brief.locator('section > .record-text').allTextContents()
    assert.equal(text.length, 6, 'Number of brief paragraphs')
    return text
  }

  await inbox.waitFor()
  await checkCounts([22, 1, 1], [1, 1, 0], 24)
  await onScreen(graph.getByText('20 copies', { exact: true }), 'Opening copy stack')
  await click('Possible link')
  const reason = await page.getByRole('dialog').innerText()
  assert.match(reason, /E-022/)
  assert.match(reason, /E-001/)
  await click('Close')
  await click('Fan out copies')
  await graph.getByText('E-017', { exact: true }).waitFor()
  await click('Stack copies')
  await tab('Item')
  await page.getByText(/Select a record in the inbox/).waitFor()
  await inbox.getByRole('button', { name: /^E-017\b/ }).click()
  await page.getByRole('article').getByRole('button', { name: /, open E-001$/ }).first().press('Enter')
  await checkSelected('E-001')
  await click('Exclude from assessment')
  await checkCounts([21, 0, 1], [1, 1, 0], 24)
  await click('Restore')
  await checkCounts([22, 1, 1], [1, 1, 0], 24)

  await tab('Brief')
  const opening = await paragraphs()
  await approval.click()
  await tab('Trace')
  await click('Add 10 copies')
  await checkCounts([32, 1, 1], [1, 1, 0], 34)
  await onScreen(graph.getByText('30 copies', { exact: true }), 'Expanded copy count')
  await onScreen(action.getByText('Brief unchanged'), 'Unchanged brief')
  await tab('Brief')
  assert.deepEqual(await paragraphs(), opening, 'Repeated reports changed the brief')
  assert.match(await brief.getByRole('status').innerText(), /Approved by/)

  await tab('Trace')
  await click('Add record')
  // No clicks or scrolls between filing and checking the judge's view.
  await checkCounts([32, 1, 1], [2, 2, 0], 35)
  await onScreen(action.getByText('Brief changed'), 'Changed brief')
  await onScreen(action.getByText(/^Warn staff about the unauthorised replacement/), 'New recommendation')
  await onScreen(finding(2).getByRole('button', { name: 'In trace' }), 'Active replacement finding')
  await onScreen(finding(2).locator('.text-count').nth(1), 'Changed origin count')
  await onScreen(graph.getByText('E-025', { exact: true }), 'New statement in the trace')
  await checkSelected('E-025')
  await tab('Brief')
  assert.match(await brief.getByRole('status').innerText(), /Changed since approval/)
  assert.match((await paragraphs())[0], /E-025/)
  // Move away from the statement before testing the return trip from a citation.
  for (const id of ['E-001', 'E-025']) {
    await brief.getByRole('button', { name: new RegExp('^Open ' + id) }).first().click()
    await page.getByRole('article', { name: 'Record ' + id }).waitFor()
    await checkSelected(id)
    await tab('Brief')
  }

  await click('Edit Next action')
  const field = brief.getByRole('textbox')
  await field.fill('Check E-999.')
  assert(await brief.getByRole('button', { name: 'Save edit' }).isDisabled(), 'Unknown evidence saved')
  await field.fill('Verify the replacement notice with the registry (E-025).')
  await click('Save edit')
  await approval.click()
  await page.reload()
  await tab('Brief')
  assert.match(await brief.getByRole('status').innerText(), /Approved by/)
  assert.match((await paragraphs())[5], /Verify the replacement notice with the registry/)
  await page.getByRole('listitem').filter({ hasText: /Added E-025,/ }).getByRole('button', { name: 'Undo' }).click()
  await checkCounts([32, 1, 1], [1, 1, 0], 34)
  assert(await approval.isDisabled(), 'Approval allowed a missing citation')
  assert.equal(await brief.getByRole('button', { name: /^Open E-025/ }).count(), 0, 'Dead citation still clickable')
  await brief.getByText('E-025 [not in file]').waitFor()
  await click('Use template for Next action')
  assert(await approval.isEnabled(), 'Returning to the template should allow approval')

  await click('Reset case')
  await click('Reset case')
  await checkCounts([22, 1, 1], [1, 1, 0], 24)
  assert.equal(await page.getByRole('button', { name: 'Undo' }).count(), 0)
  await tab('Brief')
  assert.deepEqual(await paragraphs(), opening)
  assert.match(await brief.getByRole('status').innerText(), /Awaiting analyst review/)
}

server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })
    const errors = []
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === origin) return route.continue()
      errors.push('Blocked external request to ' + url.origin)
      return route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror', err => errors.push(err.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    console.log('Testing Registry at ' + width + '×' + height)
    try {
      const suite = width === 1280
      await page.goto(suite ? origin + '/registry/' : origin)
      await page.evaluate(() => document.fonts.ready)
      const nav = page.getByRole('navigation', { name: 'Desks' })
      assert.equal(await nav.count(), suite ? 1 : 0, 'Desk switcher only belongs on the combined site')
      if (suite) {
        assert.equal(await nav.locator('[aria-current=page]').innerText(), 'Registry')
        const desks = await nav.locator(':scope > *').evaluateAll(controls => controls.map(el => [
          el.textContent, el.tagName === 'A' ? new URL(el.href).pathname : el.getAttribute('aria-current') || 'unavailable',
        ]))
        assert.deepEqual(desks.map(([name]) => name), ['ECHO', 'Response', 'Registry', 'Check'])
        const available = process.env.VITE_DESKS?.split(',')
        const route = desk => available && !available.includes(desk) ? 'unavailable' : '/' + desk + '/'
        assert.deepEqual(desks.map(([, target]) => target), ['/', route('response'), 'page', route('check')])
      }
      await exercise(page)
    } finally {
      await context.close()
      assert.deepEqual(errors, [], 'Unexpected browser or network errors')
    }
    console.log('PASS — evidence, visibility, approval, undo, reset and offline checks')
  }
} finally {
  await browser?.close()
  server.close()
}
