import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fixture = name => fileURLToPath(new URL('../../test/response/' + name, import.meta.url))

// Use a fresh page. Only the fixture PDF is uploaded, to an intercepted route.
export async function checkResponse(page, origin) {
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' })
  const click = (name, scope) => button(name, scope).click()
  const queue = page.getByRole('complementary', { name: 'Report queue' })
  const entries = queue.locator('li button')
  const panel = page.getByRole('region', { name: 'Selected file' })
  const dialog = page.getByRole('dialog')
  const picker = page.locator('.case-loader input[type=file]')
  const loader = page.locator('.case-loader')
  const checkWidth = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const more = async name => {
    await page.getByText('More', { exact: true }).click()
    await click(name)
  }
  const plain = readFileSync(fixture('tidewater-reports-plain.txt'), 'utf8').trim()
  const pdf = readFileSync(fixture('tidewater-reports.pdf'), 'base64')
  const calls = []
  const respond = async route => {
    const body = route.request().postDataJSON()
    calls.push(body.task)
    if (body.task === 'extract') {
      assert.deepEqual(body.media, { mime_type: 'application/pdf', data: pdf })
      return route.fulfill({ json: { ok: true, task: 'extract', result: { text: plain } } })
    }
    assert.equal(body.task, 'response')
    const selected = body.records.find(r => r.id === 'R-026')
    return route.fulfill({ json: { ok: true, task: 'response', result: {
      links: [], urgency: { id: selected.id, quote: selected.text.slice(0, 28), level: 'Priority', reason: 'Check this separately.' },
    } } })
  }
  await page.route('**/api/model/', respond)
  try {
    await page.goto(new URL('/response/', origin).href)
    await button('Try the example').waitFor()
    await checkWidth()
    await click('Try the example')
    assert.equal(await queue.count(), 0)
    await click('Review warning')
    await checkWidth()
    await click('Read')
    await click('Show the evidence')
    await checkWidth()
    assert.equal(await entries.count(), 9)
    await click('Volume')
    assert.match(await entries.first().innerText(), /C-001/)
    await click('Urgency')
    assert.match(await entries.first().innerText(), /C-002/)
    await click('Split R-026')
    await dialog.getByLabel('Reason for decision').fill('Check separately.')
    await click('Split report', dialog)
    assert.equal(await entries.count(), 10)
    await click('Undo last')
    assert.equal(await entries.count(), 9)
    await more('Threats and defences')
    await dialog.waitFor()
    await page.keyboard.press('Escape')
    await click('AI review')
    assert.deepEqual(calls, [])
    await click('Ask Gemini')
    await click('Reject urgency')
    const upload = async (file, expected, first, action = 'Open case') => {
      await click('Add')
      await picker.setInputFiles(fixture(file))
      await click('Review reports')
      await button(action).waitFor()
      assert.match(await loader.innerText(), expected)
      assert.match(await loader.innerText(), first)
      await checkWidth()
      await click(action)
      await click('Show the evidence')
      assert.match(await entries.first().innerText(), first)
    }
    await upload('tidewater-reports.json', /12 reports in 6 files/, /C-003/)
    await upload('tidewater-reports-plain.txt', /12 reports in 12 files/, /C-009/)
    await upload('odd-inputs.json', /3 reports need a correction/, /C-002/, 'Open 2 valid reports')
    assert.equal(await entries.count(), 2)
    await click(/^C-001 /, queue)
    await click('Report', panel)
    assert.match(await panel.innerText(), /<img src=x onerror=alert\(1\)>/)
    assert.equal(await panel.locator('img').count(), 0)
    await click('Add')
    await picker.setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('wrong') })
    await loader.getByRole('alert').waitFor()
    assert.deepEqual(calls, ['response'])
    await upload('tidewater-reports.pdf', /12 reports in 12 files/, /C-009/)
    assert.deepEqual(calls, ['response', 'extract'])
    await page.reload()
    await click('Show the evidence')
    assert.equal(await entries.count(), 12)
    console.log('PASS Response example, decisions, review, local files, PDF and saved case')
  } finally {
    await page.unroute('**/api/model/', respond)
  }
}
