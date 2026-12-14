// Run after npm run build. The browser never sends a case off the machine.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
// The repository root serves the ECHO cover. Always preview the Registry build.
const root = fileURLToPath(new URL('../', import.meta.url))
const server = await preview({ root, preview: { host: '127.0.0.1', port: 4392, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  for (const [width, height] of [[1280, 720], [390, 844], [320, 568]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', err => errors.push(err.message))
    const requests = []
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) {
        errors.push('Unexpected network request')
        return route.abort()
      }
      if (url.pathname !== '/api/model/') return route.continue()
      const body = route.request().postDataJSON()
      requests.push(body)
      if (requests.length > 1) return route.fulfill({ json: { ok: false } })
      return route.fulfill({ json: { ok: true, task: 'analyst', result: {
        answer: 'The breach remains unverified. E-001 reports a loss of access.',
        citations: [{ id: 'E-001', quote: 'No supporting record was supplied.' }],
      } } })
    })
    const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
    const chat = page.getByRole('region', { name: 'Duty analyst' })
    const ask = chat.getByRole('textbox', { name: 'Ask about this case' })
    const launcher = button('Ask the analyst')
    const capture = async name => {
      if (process.env.ANALYST_SHOTS) await page.screenshot({ path: join(process.env.ANALYST_SHOTS, name + '-' + width + '.png') })
    }
    await page.goto(width === 1280 ? origin : origin + '/?view=desk')
    if (width === 1280) {
      await button('Show the evidence').waitFor()
      assert.equal(await launcher.count(), 0, 'Chat is only available inside the case workspace')
      await button('Show the evidence').click()
    }
    await launcher.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await capture('closed')
    await launcher.click()
    await capture('start')
    await button('Is the portal breach confirmed?', chat).click()
    assert.equal(requests.length, 0)
    assert.equal(await ask.inputValue(), 'Is the portal breach confirmed?')
    await button('Ask Gemini', chat).click()
    await chat.getByText('Wire North', { exact: false }).waitFor()
    assert.equal(requests[0].records.length, 24)
    assert.equal(requests[0].task, 'analyst')
    await chat.locator('summary').first().click()
    await capture('response')
    assert(await chat.evaluate(el => el.scrollWidth === el.clientWidth && el.getBoundingClientRect().top >= 0))
    await button('Open E-001', chat).click()
    assert.equal(await chat.isVisible(), false)
    assert.equal(await page.getByRole('tab', { name: 'Item', exact: true }).getAttribute('aria-selected'), 'true')
    await launcher.click()
    await ask.fill('What should we check next?')
    await button('Ask Gemini', chat).click()
    await chat.getByText(/Local case notes/).waitFor()
    assert.equal(requests[1].history.length, 2)
    assert.equal(requests[1].context.selectedId, 'E-001')
    await capture('offline')
    await ask.fill('A caller says the staff portal was compromised.')
    await ask.press('Enter')
    await ask.pressSequentially('The time is unclear.')
    assert.equal(await ask.inputValue(), 'A caller says the staff portal was compromised.\nThe time is unclear.')
    assert.equal(requests.length, 2, 'Writing a multiline field note must not call Gemini')
    await button('File locally', chat).click()
    assert.equal(await button('File unverified', chat).isDisabled(), true)
    await chat.getByLabel('Who supplied this information?').fill('Example service desk')
    await capture('note')
    await button('File unverified', chat).click()
    await chat.getByText(/for review. Undo/).waitFor()
    assert.equal(requests.length, 2, 'Filing a note must not call Gemini')
    await button('E-026', chat).click()
    const review = page.getByRole('combobox', { name: 'Review Alleged portal compromise for E-026' })
    assert.equal(await review.inputValue(), 'unverified')
    await launcher.click()
    await ask.fill('What happened?')
    await button('Ask Gemini', chat).click()
    await chat.getByText(/Local case notes/).waitFor()
    assert.equal(requests[2].records.length, 24)
    assert.equal(requests[2].history.length, 0)
    await ask.press('Escape')
    assert.equal(await chat.isVisible(), false)
    assert.equal(await launcher.evaluate(el => el === document.activeElement), true)
    await button('New case').click()
    await button('Use example').click()
    await page.getByRole('dialog').locator('button[type=submit]').click()
    await launcher.click()
    await chat.getByText(/Hallowmere Library/).waitFor()
    assert.equal(await chat.getByText(/Local case notes/).count(), 0)
    await ask.fill('Who can use the library?')
    await button('Ask Gemini', chat).click()
    await chat.getByText(/Local case notes/).waitFor()
    assert.equal(requests[3].history.length, 0)
    assert.doesNotMatch(JSON.stringify(requests[3]), /Northbridge|Wire North/)
    assert.deepEqual(errors, [])
    await page.close()
    console.log('PASS at ' + width + '×' + height + ' — opt-in, citations, context, local fallback, filing and case isolation')
  }
} finally {
  await browser?.close()
  await server.close()
}
