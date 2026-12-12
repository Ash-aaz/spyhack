// Run after npm run build. Serve the assembled bytes from Playwright so no test contacts a provider.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, sep } from 'node:path'
import { checkDesktopInstructions } from './desktop-instructions.mjs'
import { checkRegistry } from './registry-intake-smoke.mjs'
import { checkIntake } from './check-intake-smoke.mjs'
import { checkResponse } from '../response/scripts/check-response.mjs'

const root = fileURLToPath(new URL('../dist', import.meta.url))
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
const origin = 'http://127.0.0.1'

async function checkReadRetry(page, failure) {
  const button = name => page.getByRole('button', { name, exact: true })
  await page.locator('.more-menu > summary').click()
  await button('New case').click()
  await page.getByRole('radio', { name: 'File' }).click()
  const input = page.locator('input[type=file][accept*="audio"]')
  const read = button('Read it')
  await page.getByLabel('Caption or claimed context (optional)').fill('Library opening')
  const clip = { name: 'sample.wav', mimeType: 'audio/wav', buffer: Buffer.from('fixture') }
  const requests = []
  const handle = route => {
    requests.push(route.request().postDataJSON())
    return route.fulfill({ json: { ok: true, task: 'extract', model: 'fixture',
      result: { text: 'The library opens at noon.', description: 'A recorded announcement.' } } })
  }
  await page.route('**/api/model/', handle)
  // Fail locally once, then exercise a real FileReader when the same file is selected again.
  await page.evaluate(event => {
    const read = FileReader.prototype.readAsDataURL
    FileReader.prototype.readAsDataURL = function () {
      FileReader.prototype.readAsDataURL = read
      this.dispatchEvent(new ProgressEvent(event))
    }
  }, failure)
  await input.setInputFiles(clip)
  await read.click()
  await page.getByRole('alert').filter({ hasText: /read the file/i }).waitFor()
  assert.equal(requests.length, 0)
  assert(await read.isEnabled() && await input.isEnabled())
  await input.setInputFiles(clip)
  await read.click()
  await page.locator('main .record').waitFor()
  await page.getByText('A recorded announcement.', { exact: true }).waitFor({ state: 'attached' })
  assert.equal(requests.length, 1)
  assert.equal(requests[0].caption, 'Library opening')
  assert.equal(requests[0].media.data, clip.buffer.toString('base64'))
  await page.unroute('**/api/model/', handle)
}

async function desk(name, run) {
  const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ path })
  })
  try {
    await run(page, origin)
    assert.deepEqual(errors, [])
    console.log('PASS ' + name + ' desk')
  } catch (error) {
    console.error('FAIL ' + name, error, errors)
    process.exitCode = 1
  } finally {
    await page.close()
  }
}

try {
  await Promise.all([
    desk('Registry', checkRegistry), desk('Check', checkIntake), desk('Response', checkResponse),
    desk('Desktop instructions', checkDesktopInstructions),
  ])
  for (const [width, height] of [[1280, 720], [390, 844], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' })
    page.setDefaultTimeout(5000)
    const errors = [], calls = []
    page.on('pageerror', err => errors.push(err.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.route('**/*', async route => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin === origin && url.pathname === '/api/model/') {
        const { task, records } = request.postDataJSON()
        calls.push({ task, records })
        const result = task === 'claims' ? { claims: [
          { name: 'Closure', words: ['blue line'], records: [{ id: 'E-001', quote: 'blue line closes', stance: 'for' }] },
          { name: 'Invented', records: [{ id: 'E-002', quote: 'This quotation is false' }] },
        ] } : { links: [{ from: 'E-002', to: 'E-001', quote_from: 'stop for repairs', quote_to: 'closes until noon' }] }
        return route.fulfill({ json: { ok: true, task, model: 'fixture', result } })
      }
      const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''))
      if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) {
        errors.push(request.url())
        return route.abort()
      }
      return route.fulfill({ path })
    })
    const button = name => page.getByRole('button', { name, exact: true })
    const click = name => button(name).click()
    const text = async () => page.locator('body').innerText()
    const fits = async () => {
      await page.evaluate(() => document.fonts.ready)
      assert(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth), 'Horizontal scroll at ' + page.url())
    }
    let openedThirdFile = false
    page.on('request', req => {
      if (!openedThirdFile && req.url().includes('/ashaaz-')) errors.push('Staff file 03 loaded before it was opened')
    })
    await page.goto(origin)
    await fits()
    for (const name of ['Registry', 'Check', 'Response']) {
      const url = origin + '/' + name.toLowerCase() + '/'
      await page.getByRole('link', { name: 'Open ' + name, exact: true }).click()
      await page.waitForURL(url)
      await page.locator('main').first().waitFor()
      await fits()
      await page.goto(origin)
    }
    console.log('PASS cover links at ' + width)
    for (const trigger of ['ECHO', 'Staff file 01']) {
      await click(trigger)
      const dialog = page.getByRole('dialog')
      const image = dialog.locator('img')
      assert.equal(await button('File 03').count(), 0)
      for (const [person, next] of [
        ['Olli', 'File 02'], ['Anni', 'File 03'], ['Ashaaz', 'File 02'], ['Anni', 'File 01'],
        ['Olli', 'File 02'], ['Anni', 'File 03'], ['Ashaaz', 'File 01'], ['Olli', ''],
      ]) {
        await image.evaluate(img => img.decode())
        assert.equal(await image.getAttribute('alt'), 'Portrait of ' + person)
        assert.equal(await dialog.locator('strong').innerText(), person)
        if (person === 'Ashaaz') {
          assert.match(await dialog.innerText(), /Staff file 03/)
          assert.match(await image.getAttribute('src'), /ashaaz-.*\.png/)
          assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
        }
        if (next === 'File 03') openedThirdFile = true
        if (next) await click(next)
      }
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      assert(await button(trigger).evaluate(el => document.activeElement === el))
    }
    const tutorial = async name => {
      await page.goto(origin)
      await page.getByRole('link', { name: name + ' tutorial' }).click()
      await button('Exit demo').waitFor()
      await fits()
    }
    await tutorial('Response')
    await page.locator('.rd-choice').filter({ hasText: 'Review C-001' }).click()
    assert.match(await text(), /count shows/)
    await page.locator('.rd-choice').filter({ hasText: 'Review C-002' }).click()
    await page.locator('.rd-choice').filter({ hasText: 'Choose R-026' }).click()
    await fits()
    await click('Open Response')
    assert.match(await text(), /40 reports/)
    await click('Staff warning')
    assert.match(await text(), /R-026/)
    await tutorial('Check')
    await page.locator('.check-demo-sentence').filter({ hasText: 'ANON' }).click()
    await page.locator('.guide-primary').click()
    await fits()
    await click('Open Check')
    await page.locator('.check-paste textarea').fill('The library will stay open on Sunday, according to a librarian.')
    await click('Read it')
    await page.locator('main .record').waitFor()
    await checkReadRetry(page, width === 390 ? 'abort' : 'error')
    await tutorial('Registry')
    await click('Add 10 copies')
    assert.match(await text(), /brief is unchanged/i)
    await click('Add record E-025')
    await fits()
    await click('Open Registry')
    await click('Show the evidence')
    await click('Records (24)')
    assert.match(await text(), /24 items/)
    await button('Show 20 copies of E-001').press('Enter')
    await button('Hide 20 copies of E-001').waitFor()
    await click('Stack copies')
    assert.equal(calls.length, 0, 'A demo contacted the model')
    const create = async (name, ask) => {
      await click('New case')
      const dialog = page.getByRole('dialog')
      await dialog.getByLabel('Case name').fill(name)
      await dialog.getByLabel('Reports', { exact: true }).fill('The blue line closes until noon.\n---\nTrains on the blue line stop for repairs.')
      const opt = dialog.getByRole('checkbox', { name: 'Ask Gemini for suggestions' })
      assert.equal(await opt.isChecked(), false)
      if (ask) await opt.check()
      await click('Open case')
      await page.getByRole('heading', { level: 1 }).filter({ hasText: name }).waitFor()
    }
    await create('Local file', false)
    assert.equal(calls.length, 0)
    await create('Transport', true)
    await button('Accept claim').waitFor()
    assert.doesNotMatch(await text(), /Invented/)
    await click('Accept claim')
    await click('Accept link')
    await page.getByText('1 copy', { exact: true }).waitFor()
    await page.reload()
    await click('Show the evidence')
    await page.getByText('1 copy', { exact: true }).waitFor()
    await button('Undo').first().click()
    await click('Reject link')
    await click('Open cases')
    await page.locator('.shelf-select').filter({ hasText: 'Local file' }).click()
    assert.doesNotMatch(await text(), /Rejected Gemini/)
    await fits()
    assert.deepEqual(calls.map(c => c.task).sort(), ['claims', 'links'])
    assert.deepEqual(errors, [])
    console.log('PASS ' + width + '×' + height + ' • photos, three tutorials, file retry, case isolation, model fixtures and undo')
    await page.close()
  }
} catch (error) {
  console.error('FAIL assembled site', error)
  process.exitCode = 1
} finally {
  await browser.close()
}
