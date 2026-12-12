// Run with npm run test:browser after a production build. See README.md.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const root = fileURLToPath(new URL('../', import.meta.url))

function controls(page) {
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' })
  const click = (name, scope) => button(name, scope).click()
  const panel = page.getByRole('region', { name: 'Selected file' })
  const queue = page.getByRole('complementary', { name: 'Report queue' })
  const right = page.getByRole('complementary', { name: 'Decisions' })
  const dialog = page.getByRole('dialog')
  const reset = async () => {
    await click('Reset')
    await click('Reset exercise', dialog)
  }
  return { button, click, panel, queue, right, dialog, reset }
}

async function onScreen(locator) {
  await locator.waitFor()
  const fraction = await locator.evaluate(node => new Promise(resolve => {
    const observer = new IntersectionObserver(([entry]) => {
      observer.disconnect()
      resolve(entry.intersectionRatio)
    })
    observer.observe(node)
  }))
  assert(fraction >= 0.99, 'Important evidence needs scrolling or is clipped')
}

async function instructions(page) {
  const { button, click, panel, queue, right, reset } = controls(page)
  const guide = page.getByRole('region', { name: 'How to use Response' })
  const steps = guide.getByRole('list')
  const queueHeight = () => queue.getByRole('list').evaluate(node => node.clientHeight)
  const follow = async (step, tab) => {
    await button(step, guide).press('Enter')
    assert.equal(await button(tab, panel).getAttribute('aria-pressed'), 'true')
    assert(await button(tab, panel).evaluate(node => node.matches(':focus')))
  }

  await onScreen(guide)
  for (const role of ['banner', 'contentinfo']) {
    await onScreen(page.getByRole(role).getByText('Fictional exercise'))
  }
  const height = await queueHeight()
  assert.equal(await button('Hide instructions').getAttribute('aria-expanded'), 'true')
  await click('Hide instructions')
  assert(await steps.isHidden())
  assert.equal(await button('Show instructions').getAttribute('aria-expanded'), 'false')
  assert(await queueHeight() > height)
  await button('Show instructions').press('Enter')
  await follow('Read R-026', 'Report')
  assert.match(await panel.innerText(), /I entered my bank details/)
  await follow('Compare evidence', 'Evidence')
  await follow('Review the warning', 'Staff warning')
  await click('R-002', panel.locator('.warning > .refs'))
  await follow('Read R-002', 'Report')
  await click(/^C-009 /, queue)
  await follow('Read R-037', 'Report')
  await follow('Check evidence', 'Evidence')
  assert.equal(await button('Undo last', right).count(), 0)
  await follow('Review the warning', 'Staff warning')
  await click('Approve locally')
  assert.match(await guide.innerText(), /copy the text you approved/)
  await click('Undo last')
  assert.match(await guide.innerText(), /before approval/)
  await page.emulateMedia({ media: 'print' })
  assert(await guide.isHidden())
  assert(await panel.getByText(/Open a report number/).isHidden())
  assert(await panel.getByRole('heading', { name: 'Staff warning' }).isVisible())
  await page.emulateMedia({ media: 'screen' })
  await click('Hide instructions')
  await reset()
  await onScreen(button('Read R-026', guide))
}

async function modelReview(page) {
  const { click, button, panel, dialog, queue, right, reset } = controls(page)
  const calls = []
  await page.route('**/api/model/', async route => {
    const body = route.request().postDataJSON()
    calls.push(body)
    if (calls.length === 2) return route.fulfill({ status: 200, json: { ok: false } })
    const selected = body.records.find(r => r.id === 'R-026')
    const outside = body.records.find(r => r.id === 'R-037')
    const quote = selected.text.slice(0, 28)
    await route.fulfill({ json: { ok: true, task: 'response', result: {
      urgency: { id: selected.id, quote, level: 'Priority', reason: 'Review this separately.' },
      warning: { id: selected.id, quote, text: 'Contact the service desk using the staff directory.' },
      links: [{ from: selected.id, to: outside.id, quote_from: quote, quote_to: outside.text.slice(0, 25) }],
    } } })
  })
  await page.context().setOffline(false)
  await click('Threats and defences')
  assert.match(await dialog.innerText(), /Instructions hidden in a report/)
  await page.keyboard.press('Escape')
  await click('AI review')
  assert.match(await panel.innerText(), /Google/)
  assert.equal(calls.length, 0)
  await click('Ask Gemini')
  await button('Reject urgency').waitFor()
  assert.equal(calls.length, 1)
  assert.equal(calls[0].task, 'response')
  assert.deepEqual(calls[0].focusIds, ['R-002', 'R-026'])
  assert(calls[0].records.every(r => Object.keys(r).sort().join() === 'id,text'))
  assert.equal(await button('Undo last', right).count(), 0)
  await click('Reject urgency')
  assert.equal(await button('Set Priority').count(), 0)
  await queue.locator('li button').nth(1).click()
  await queue.locator('li button').first().click()
  await click('AI review')
  assert.equal(await button('Set Priority').count(), 0)
  assert.equal(calls.length, 1)
  await click('Review merge with C-009')
  assert(await button('Merge files', dialog).isDisabled())
  await click('Cancel', dialog)
  await click('Reject link to C-009')
  assert.equal(await queue.locator('li button').count(), 9)
  await click('Use this draft')
  assert.match(await panel.innerText(), /Gemini draft/)
  assert(await button('Approve locally').isEnabled())
  await click('Approve locally')
  assert.match(await panel.innerText(), /Gemini draft, approved/)
  await click('AI review')
  await click('Ask Gemini again')
  await panel.getByText(/could not complete/).waitFor()
  await click('Use local rules')
  assert(await button('Review warning').isVisible())
  await reset()
}

async function decisions(page) {
  const { button, click, panel, queue, right, dialog, reset } = controls(page)
  const entries = queue.locator('li button')
  const note = text => dialog.getByLabel('Reason for decision').fill(text)
  const opening = await panel.innerText()
  assert.equal(await entries.count(), 9)
  assert.match(await entries.first().innerText(), /C-002/)
  for (const item of [/2 Review first/, /12 Most reported/, 'R-026']) await onScreen(button(item, right))
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width)

  await button('How it works').press('Enter')
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  assert(await button('How it works').evaluate(el => el.matches(':focus')))
  await click('Volume')
  assert.match(await entries.first().innerText(), /C-001/)
  await click('Urgency')
  await button('R-026', right).press('Enter')
  assert.match(await panel.innerText(), /I entered my bank details/)
  await click('Evidence')
  await click(/^Sender 2/, panel)
  assert.match(await panel.innerText(), /notice@pay-desk\.example/)
  await click('R-026', panel)
  const current = panel.locator('button[aria-current="true"]')
  assert.equal(await current.innerText(), 'R-026')
  await click('R-002', panel)
  assert.equal(await current.innerText(), 'R-002')
  await click('Evidence', panel)

  await click('Review warning')
  await click('R-026', panel.locator('.indicator').first())
  assert.equal(await current.innerText(), 'R-026')
  await click('Staff warning', panel)
  await click('Edit wording')
  const edit = dialog.getByRole('textbox')
  await edit.fill('Check the payroll notice with the service desk. Review R-026.')
  await click('Save wording', dialog)
  await click('Approve locally')
  assert.match(await panel.innerText(), /Approved locally/)
  await click('Copy warning')
  const fallback = panel.getByRole('textbox', { name: 'Select the plain text and copy it' })
  assert.match(await fallback.inputValue(), /R-002, R-026/)

  await click('Change urgency')
  await dialog.locator('select').selectOption('Routine')
  assert(await button('Save urgency', dialog).isDisabled())
  await note('Follow-up assigned.')
  await click('Save urgency', dialog)
  assert(await button('Approve locally').isEnabled())
  assert.doesNotMatch(await entries.first().innerText(), /C-002/)
  await click('Change urgency')
  assert.equal(await dialog.getByLabel('Analyst urgency').inputValue(), 'Routine')
  await click('Cancel', dialog)
  await click('Undo last')
  assert.match(await panel.innerText(), /Approved locally/)

  await click('Evidence')
  await click('Split R-026')
  assert.match(await dialog.innerText(), /C-002 keeps 1\. Suggested urgency Priority\./)
  assert.match(await dialog.innerText(), /R-026 opens a separate file at Immediate\./)
  await note('Check separately.')
  await click('Split report', dialog)
  assert.equal(await entries.count(), 10)
  await click(/^C-002 /, queue)
  await click('Staff warning')
  assert.doesNotMatch(await panel.innerText(), /R-026|Approved locally|payroll notice/)
  await click('Undo last')
  assert.match(await panel.innerText(), /Approved locally/)
  await reset()
  assert.equal(await panel.innerText(), opening)

  await click(/^C-003 /, queue)
  await click(/^Wording/, panel)
  assert.match(await panel.innerText(), /Different or missing/)
  await click('R-028', panel)
  assert.equal(await current.innerText(), 'R-028')
  await click('Evidence', panel)
  await click('Split R-028')
  await note('Library reservation confirmed.')
  await click('Split report', dialog)
  await click(/^C-008 /, queue)
  await click('Keep separate from C-009')
  assert.equal(await button(/^C-009 \//, panel).count(), 0)
  await click(/^C-009 /, queue)
  assert.equal(await button(/^C-008 \//, panel).count(), 0)
  await click('Undo last')
  await click(/^C-009 \//, panel)
  assert.match(await dialog.innerText(), /R-037/)
  assert.match(await dialog.innerText(), /After merge \/ 3 reports\./)
  await click('Cancel', dialog)
  await click('Merge files', panel)
  const target = dialog.getByLabel('Merge into C-008')
  assert.equal(await target.inputValue(), 'C-009')
  await target.selectOption('C-001')
  assert.match(await dialog.innerText(), /After merge \/ 14 reports\./)
  await target.selectOption('C-009')
  assert.match(await dialog.innerText(), /After merge \/ 3 reports\./)
  await note('Same works order confirmed.')
  await click('Merge files', dialog)
  assert.equal(await entries.count(), 9)
  assert.match(await panel.innerText(), /C-008 \/ 3 reports/i)
  assert.match(await panel.innerText(), /R-037/)
  assert.equal(await button(/^C-009 /, queue).count(), 0)
  await click('Undo last')
  assert.equal(await entries.count(), 10)
  await reset()
}

async function intake(page) {
  const { button, click, panel, queue, dialog, reset } = controls(page)
  const text = dialog.getByLabel(/Report text/)
  const send = button('File report', dialog)
  await click('Add report')
  for (const value of ['', ' \n ', 'x'.repeat(50_000)]) {
    await text.fill(value)
    assert(await send.isDisabled(), 'Invalid report was accepted')
  }
  await text.fill('한글\n中文\nமொழி\n<img src="https://image.example/none">')
  await dialog.getByLabel(/Sender mailbox/).fill('broken@@invalid')
  await dialog.getByLabel(/Destination host/).fill('missing address')
  await dialog.getByLabel(/Subject/).fill('<b>Daily update</b>')
  await dialog.getByLabel(/Reported staff action/).selectOption('paid')
  await send.press('Enter')
  assert.match(await queue.innerText(), /41 reports/)
  await click('Report')
  assert.equal(await panel.locator('img,script,iframe,a').count(), 0)
  assert.match(await panel.innerText(), /<img src=/)
  await click('Staff warning')
  assert.doesNotMatch(await panel.innerText(), /image\.example|broken@@|<img/)
  await click('Undo last')
  assert.match(await queue.innerText(), /40 reports/)
  await click('Add report')
  await text.fill('A second report about a maintenance calendar.')
  await click('File report', dialog)
  assert.match(await panel.innerText(), /R-042/)

  const registry = page.getByRole('link', { name: 'Registry', exact: true })
  if (await registry.count()) {
    await registry.press('Enter')
    await dialog.waitFor()
    assert.match(await dialog.innerText(), /Leaving will clear/)
    await click('Cancel', dialog)
    assert.match(await panel.innerText(), /R-042/)
  }
  await click('Volume')
  await reset()
  assert.match(await queue.locator('li button').first().innerText(), /C-002/)

  for (const host of ['r-312.example', 'help.r-312.example', 'desk.example']) {
    await click('Add report')
    await dialog.getByLabel(/Destination host/).fill(host)
    await text.fill('Winter timetable update')
    await click('File report', dialog)
    await click('Review warning')
    await click('Approve locally')
    assert.match(await panel.innerText(), /Approved locally/)
    await click('Edit wording')
    const edit = dialog.getByRole('textbox')
    await edit.fill((await edit.inputValue()) + ' See R-312.')
    assert(await button('Save wording', dialog).isDisabled())
    assert.match(await dialog.innerText(), /R-312 is outside this file/)
    await click('Cancel', dialog)
    await reset()
  }
}

async function photo(page) {
  const { click, dialog, queue } = controls(page)
  const portrait = page.getByRole('img', { name: 'Roshan' })
  for (const [name, field] of [['ROSHAN', /Report text/], ['rOsHaN', /Subject/]]) {
    await click('Add report')
    await dialog.getByLabel(/Report text/).fill('An ordinary reminder.')
    await dialog.getByLabel(field).fill('A reminder for ' + name + '.')
    assert.equal(await portrait.count(), 0)
    await click('File report', dialog)
    await portrait.waitFor()
    assert.equal(await portrait.evaluate(async img => { await img.decode(); return img.naturalWidth }), 800)
    const size = await portrait.boundingBox()
    assert.equal(size.width, page.viewportSize().width)
    assert.equal(size.height, page.viewportSize().height)
    assert.equal(await page.locator('audio, video, iframe').count(), 0)
    if (name === 'ROSHAN') await click('Close photo')
    else await page.keyboard.press('Escape')
    await portrait.waitFor({ state: 'detached' })
    assert.match(await queue.innerText(), /41 reports/)
    await click('Undo last')
    assert.match(await queue.innerText(), /40 reports/)
  }
}

const server = await preview({
  root, base: '/response/', configFile: false,
  preview: { host: '127.0.0.1', port: 0, open: false },
})
let browser
try {
  const url = new URL('/response/', server.resolvedUrls.local[0])
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  for (const [width, height] of [[1280, 720], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })
    const errors = []
    try {
      await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === url.origin) return route.continue()
        errors.push('External request attempted')
        return route.abort()
      })
      // Simulate a blocked clipboard without writing to the reviewer's clipboard.
      await context.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined })
      })
      const page = await context.newPage()
      page.setDefaultTimeout(5000)
      page.on('pageerror', e => errors.push(e.message))
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
      page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
      page.on('requestfailed', r => errors.push(r.url()))
      await page.goto(url.href)
      await page.getByRole('heading', { name: 'Report queue' }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      await context.setOffline(true)
      await instructions(page)
      await decisions(page)
      await intake(page)
      await photo(page)
      await modelReview(page)
      assert.deepEqual(errors, [])
      console.log('PASS', width + '×' + height, 'offline decisions, input handling, approvals, undo and reset')
    } finally {
      await context.close()
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
