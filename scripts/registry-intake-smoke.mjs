import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import handler from '../api/model.js'

const fixture = name => fileURLToPath(new URL('../test/registry/' + name, import.meta.url))
const read = name => readFileSync(fixture(name), 'utf8')

// Exercise the real, local unpdf path without making any provider request.
async function extract(pdf) {
  const body = { task: 'extract', media: { mime_type: 'application/pdf', data: readFileSync(pdf, 'base64') } }
  const key = process.env.GEMINI_API_KEY
  try {
    process.env.GEMINI_API_KEY = 'fixture-only'
    return await handler({ method: 'POST', headers: {}, body }, {
      setHeader() {}, status() { return this }, json(value) { return value },
    })
  } finally {
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
  }
}

export async function checkRegistry(page, origin) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const visible = text => page.getByText(text, { exact: true }).first().waitFor()
  const dialog = page.getByRole('dialog')
  const upload = dialog.locator('input[type=file]')
  const reports = dialog.locator('textarea[aria-describedby="report-help"]')
  const heading = name => page.getByRole('heading', { level: 1 }).filter({ hasText: name }).waitFor()
  await page.goto(origin + '/registry/')
  await click('Show the evidence')
  await click('Records (24)')
  await visible('24 items')
  await click('Add 10 copies')
  await visible('34 items')
  await visible('Brief unchanged')
  await click('Add record')
  await visible('35 items')
  await page.getByRole('tab', { name: 'Brief' }).click()
  await click('Approve brief')
  console.log('PASS Registry · Northbridge copies, new evidence and approval')
  const start = async (name, importFile = true) => {
    await click('New case')
    await dialog.getByLabel('Case name').fill(name)
    if (importFile) await dialog.getByText('Import a file or a screenshot').click()
  }
  const open = async (name, count) => {
    assert.equal(await dialog.getByRole('checkbox', { name: 'Ask Gemini for suggestions' }).isChecked(), false)
    await click('Open case')
    await heading(name)
    await visible(count + ' items')
  }
  await start('Market', false)
  await reports.fill(read('brindle-market-paste.txt'))
  await open('Market', 4)
  for (const [name, file, count] of [
    ['Footbridge', 'marlow-footbridge.json', JSON.parse(read('marlow-footbridge.json')).records.length],
    ['Boathouse', 'saltmarsh-boathouse.csv', 6],
  ]) {
    await start(name)
    await upload.setInputFiles(fixture(file))
    await visible('Record 1 of ' + count)
    await open(name, count)
  }
  console.log('PASS Registry · paste, JSON and CSV')
  await start('PDF review')
  await reports.fill('Keep this draft.')
  const select = buffer => upload.setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer })
  await select(Buffer.alloc(3 * 1024 * 1024 + 1))
  await visible('Choose a PDF of 3 MB or less.')
  await select(Buffer.from('broken'))
  await visible('This file does not look like a PDF. Choose another file.')
  const pdf = fixture('brindle-market.pdf')
  const api = '**/api/model/'
  for (const [json, expected] of [
    [{ ok: false, reason: 'Protected file.' }, 'Protected file.'],
    [{ ok: true, result: { text: '  ' } }, 'No text was found. Choose a PDF with a text layer or paste the report.'],
  ]) {
    await page.route(api, route => route.fulfill({ json }), { times: 1 })
    await upload.setInputFiles(pdf)
    await visible(expected)
    assert.equal(await reports.inputValue(), 'Keep this draft.')
  }
  const reply = await extract(pdf)
  assert.equal(reply.ok, true, reply.reason)
  let sent
  await page.route(api, route => {
    sent = route.request().postDataJSON()
    return route.fulfill({ json: reply })
  }, { times: 1 })
  await upload.setInputFiles(pdf)
  await page.waitForFunction(() => document.querySelector('textarea[aria-describedby="report-help"]')?.value.includes('Brindle'))
  assert.equal(sent.media.data, readFileSync(pdf).toString('base64'))
  assert.equal(sent.task, 'extract')
  assert.equal(sent.media.mime_type, 'application/pdf')
  assert.equal(await reports.inputValue(), reply.result.text)
  await reports.fill(reply.result.text.trim() + ' Reviewed.')
  await open('PDF review', 4)
  await click('Open cases')
  await page.locator('.shelf-select').filter({ hasText: 'Footbridge' }).click()
  await heading('Footbridge')
  await page.reload()
  await click('Show the evidence')
  await heading('Footbridge')
  console.log('PASS Registry · PDF validation, retry, extraction, edit, case switching and reload')
}
