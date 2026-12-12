// See scripts/README.md for the site and --offline rehearsals.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const offline = process.argv.includes('--offline')
const offlineFile = new URL('../offline/ECHO-Registry.html', import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')

// Only the normal site rehearsal needs a server or dist/. Keep it to one immutable build snapshot.
function siteServer() {
  const root = fileURLToPath(new URL('../dist/', import.meta.url))
  assert(existsSync(join(root, 'index.html')), 'Build Registry with npm run build first')
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }
  const files = new Map()
  for (const entry of readdirSync(root, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue
    const file = join(entry.parentPath, entry.name)
    files.set('/' + relative(root, file).split(sep).join('/'), readFileSync(file))
  }
  return createServer((req, res) => {
    const route = req.url.split('?')[0].replace(/^\/registry\//, '/')
    const path = route === '/' ? '/index.html' : route
    if (!files.has(path)) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' })
    res.end(files.get(path))
  })
}

async function checkStandaloneFile(page) {
  assert.equal(page.url(), offlineFile.href)
  await page.locator('h1').waitFor()
  const info = await page.evaluate(async () => {
    await document.fonts.ready
    const loaded = [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family)
    const notices = JSON.parse(document.getElementById('third-party-licenses').textContent)
    return {
      online: navigator.onLine,
      dependencies: document.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="modulepreload"]').length,
      fonts: [...new Set(loaded)],
      licensed: notices.filter(n => n.text).map(n => n.name),
    }
  })
  assert.equal(info.online, false)
  assert.equal(info.dependencies, 0, 'Standalone document references external scripts or styles')
  for (const family of ['IBM Plex Sans', 'IBM Plex Sans Condensed', 'Courier Prime']) {
    assert(info.fonts.includes(family), 'Font did not load from the HTML file — ' + family)
  }
  for (const name of ['react', '@xyflow/react', '@fontsource/ibm-plex-sans', '@fontsource/ibm-plex-sans-condensed', '@fontsource/courier-prime']) {
    assert(info.licensed.includes(name), 'Missing offline notice for ' + name)
  }
}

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

async function openRecords(page, total) {
  await page.getByRole('button', { name: 'Show the evidence', exact: true }).click()
  await page.getByRole('button', { name: `Records (${total})`, exact: true }).click()
}

async function exercise(page) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const tab = name => page.getByRole('tab', { name, exact: true }).click()
  const finding = n => page.getByRole('region', { name: 'Finding ' + n, exact: true })
  const action = page.getByRole('region', { name: 'Suggested action' })
  const graph = page.locator('.react-flow')
  const brief = page.getByRole('article', { name: 'Intelligence brief' })
  const approval = brief.getByRole('button', { name: 'Approve brief' })
  const inbox = page.locator('aside').filter({ has: page.getByRole('heading', { name: 'Inbox' }) })
  const inboxRecord = id => inbox.getByRole('button', { name: new RegExp('^' + id + '\\b') })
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
    assert.equal(await inbox.locator('button[aria-current="true"]').count(), 1, 'One selected record')
    assert.equal(await inboxRecord(id).getAttribute('aria-current'), 'true', id + ' selected')
    await onScreen(inboxRecord(id), id + ' in the inbox')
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
  await inboxRecord('E-017').click()
  await page.getByRole('article').getByRole('button', { name: /, open E-001$/ }).first().press('Enter')
  await checkSelected('E-001')
  const article = page.getByRole('article', { name: 'Record E-001', exact: true })
  const headline = 'Northbridge staff portal may have been compromised'
  await onScreen(inboxRecord('E-001').getByText('Wire North', { exact: true }), 'Inbox sender')
  await onScreen(inboxRecord('E-001').getByText(headline, { exact: true }), 'Inbox subject')
  await onScreen(article.getByRole('heading', { name: headline, exact: true }), 'Article headline')
  await onScreen(article.getByText('Wire North', { exact: true }), 'Article sender')
  const references = article.locator('details').filter({ hasText: 'Recorded references (1)' })
  assert.equal(await references.evaluate(element => element.open), false, 'References start collapsed')
  await references.getByText('Recorded references (1)', { exact: true }).click()
  await references.getByRole('button', { name: 'E-003', exact: true }).click()
  await checkSelected('E-003')
  await inboxRecord('E-001').click()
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
  const updatedFinding = await finding(1).ariaSnapshot()
  assert.match(updatedFinding, /Previously 22, now 32/, 'Mentions should distinguish the previous and current counts')
  assert.doesNotMatch(updatedFinding, /2232/, 'Mentions read as a single joined number')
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
  await click('Summary')
  await click('3 Decide')
  const decision = await page.locator('main').innerText()
  assert.equal(decision.match(/Warn staff about the unauthorised replacement messages\./g)?.length, 1)
  assert.match(decision, /Request the independent incident review\./)
  await click('Open the brief')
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
  await openRecords(page, 35)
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

  // A corroborating copy can leave the template identical. A human's citation still matters.
  await click('Edit Next action')
  await field.fill('Ask the service desk about the article copied in E-002.')
  await click('Save edit')
  await approval.click()
  await inboxRecord('E-002').click()
  await click('Exclude from assessment')
  await tab('Brief')
  await brief.getByText('E-002 [excluded]', { exact: true }).waitFor()
  assert.match(await action.innerText(), /Review edits/)
  assert.match(await brief.getByRole('status').innerText(), /Review required/)
  assert(await approval.isDisabled(), 'Excluded analyst citation allowed reapproval')
  await page.emulateMedia({ media: 'print' })
  assert.doesNotMatch(await brief.innerText(), /Approved by/)
  assert.match(await brief.innerText(), /E-002 \[excluded\]/)
  await page.emulateMedia({ media: 'screen' })

  await click('Reset case')
  await click('Reset case')
  await tab('Brief')
  await click('Edit Confidence and reasons')
  const pending = 'Consider the source of E-001 before handover.'
  await field.fill(pending)
  await finding(1).getByRole('button', { name: 'High', exact: true }).click()
  assert.equal(await field.inputValue(), pending, 'Evidence update replaced the pending text')
  await tab('Trace')
  assert.match(await action.innerText(), /Resume edit/)
  await page.getByRole('tab', { name: 'Trace' }).press('End')
  assert.equal(await field.inputValue(), pending, 'Changing tabs lost a pending edit')
  await brief.getByText('Evidence changed since this edit').waitFor()
  assert(!await page.evaluate(value => localStorage.getItem('echo-log-v1')?.includes(value), pending))
  await click('Confirm revised wording')
  assert.equal((await paragraphs())[3], pending)

  await click('Reset case')
  await click('Reset case')
  const form = async () => {
    await click('Type a record')
    await inbox.getByRole('textbox', { name: 'Source', exact: true }).fill('Northbridge duty desk')
  }
  const text = inbox.getByRole('textbox', { name: 'Text', exact: true })
  const stance = inbox.getByRole('combobox', { name: 'Alleged portal compromise' })
  const file = inbox.getByRole('button', { name: 'Add record', exact: true })
  await form()
  await text.fill('The staff portal was not compromised.')
  assert.equal(await stance.inputValue(), 'unverified')
  await file.click()
  await checkCounts([22, 1, 1], [1, 1, 0], 25)
  assert.match(await action.innerText(), /Caution staff/)
  // Older builds saved the document type but never asked the analyst for a decision.
  await page.evaluate(() => {
    const log = JSON.parse(localStorage.getItem('echo-log-v1'))
    delete log[0].act.items[0].review
    log[0].act.label = 'a typed internal report'
    localStorage.setItem('echo-log-v1', JSON.stringify(log))
  })
  await page.reload()
  await openRecords(page, 25)
  await inbox.waitFor()
  await checkCounts([22, 1, 1], [1, 1, 0], 25)
  assert.match(await action.innerText(), /Caution staff/)
  await form()
  await text.fill('Our review confirmed the staff portal was compromised.')
  await stance.selectOption('direct')
  await text.fill('We cannot confirm whether the staff portal was compromised.')
  assert.equal(await stance.inputValue(), 'unverified', 'New wording inherited a previous decision')
  await file.click()
  await checkCounts([22, 1, 1], [1, 1, 0], 26)
  await form()
  await text.fill('Our review confirmed the staff portal was compromised.')
  await stance.selectOption('direct')
  await file.click()
  // The positive control shares "the staff portal was compromised" with E-022.
  // Similar wording flags another possible link but keeps both origins separate.
  await checkCounts([23, 2, 2], [1, 1, 0], 27)
  assert.match(await action.innerText(), /Warn staff that the portal may be compromised/)
  await page.reload()
  await openRecords(page, 27)
  await inbox.waitFor()
  await checkCounts([23, 2, 2], [1, 1, 0], 27)
  await click('Reset case')
  await click('Reset case')

  // Review the original item later. Undo must withdraw the decision and keep the record.
  await form()
  await text.fill('Our review confirmed the staff portal was compromised.')
  await file.click()
  const record = inboxRecord('E-026')
  const review = page.getByRole('combobox', { name: 'Review Alleged portal compromise for E-026' })
  await record.click()
  assert.equal(await review.inputValue(), 'unverified')
  await checkCounts([22, 1, 1], [1, 1, 0], 25)
  await review.selectOption({ label: 'Direct support' })
  await checkCounts([23, 2, 2], [1, 1, 0], 25)
  await page.reload()
  await openRecords(page, 25)
  await record.click()
  assert.equal(await review.inputValue(), 'direct')
  await checkCounts([23, 2, 2], [1, 1, 0], 25)
  await page.getByRole('listitem').filter({ hasText: /Reviewed E-026.*Direct support/ }).getByRole('button', { name: 'Undo' }).click()
  assert.equal(await review.inputValue(), 'unverified')
  await checkCounts([22, 1, 1], [1, 1, 0], 25)
  assert.match(await action.locator('p').last().innerText(), /^Caution staff/)
  await tab('Brief')
  await click('Edit Key judgement')
  await field.fill('Confirmed by E-026.')
  assert(await brief.getByRole('button', { name: 'Save edit' }).isDisabled(), 'Unverified record passed as evidence')
  await brief.getByText(/Review E-026 in Item/).waitFor()
  await brief.getByRole('button', { name: 'Cancel', exact: true }).click()
  await click('Edit Gaps')
  await field.fill('Check E-026 with the duty desk.')
  await click('Save edit')
  await approval.click()
  await page.emulateMedia({ media: 'print' })
  assert.match(await brief.innerText(), /E-026 \[unverified\]/)
  await page.emulateMedia({ media: 'screen' })
  await click('Reset case')
  await click('Reset case')
}

const server = offline ? undefined : siteServer()
let origin
if (server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = 'http://127.0.0.1:' + server.address().port
} else {
  assert(existsSync(offlineFile), 'Build the standalone file with npm run build:offline first')
}
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })
    const errors = []
    await context.route('**/*', route => {
      const request = route.request()
      const url = new URL(request.url())
      const allowed = offline ? request.isNavigationRequest() && url.href === offlineFile.href : url.origin === origin
      if (allowed) return route.continue()
      errors.push('Blocked external request to ' + url.href.slice(0, 160))
      return route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror', err => errors.push(err.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    console.log('Testing Registry ' + (offline ? 'from disk, network disabled' : 'on loopback') + ' at ' + width + '×' + height)
    try {
      const suite = !offline && width === 1280
      await page.goto(offline ? offlineFile.href : suite ? origin + '/registry/' : origin)
      // Routing already refuses all other URLs. Apply offline mode to the file renderer
      // because Chromium can replace the blank page’s renderer during navigation.
      if (offline) await context.setOffline(true)
      await openRecords(page, 24)
      if (offline) await checkStandaloneFile(page)
      else await page.evaluate(() => document.fonts.ready)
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
  server?.close()
}
