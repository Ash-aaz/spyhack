// Exercise the assembled Check desk. The caller serves local static assets only.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('../test/check/', import.meta.url))
const read = name => readFileSync(join(dir, name), 'utf8').trim()
const link = 'https://notice.example/bridge'
const article = 'The Harbour Road bridge will close on Monday, Ruth Adeyemi of Northbridge City Council said. Tom Hale, a spokesperson for the Northbridge Bus Company, said buses would be diverted.'
const pdfText = 'Tidewater College posted a new library timetable. The library reopens on Monday.'
const imageText = 'The Tidewater College west car park will stay open.'

export async function checkIntake(page, origin) {
  const pdfName = 'college-car-park-notice.pdf'
  const json = {
    name: 'Tidewater reports',
    records: ['01-named-sources.txt', '02-unnamed-sources.txt'].map(name => ({ text: read(name) })),
  }
  const png = readFileSync(join(dir, 'fictional-post.png'))
  const api = /\/api\/model\/?(?:\?.*)?$/
  const calls = []
  const mock = async route => {
    const request = route.request()
    const body = request.postDataJSON()
    calls.push(body)
    let result
    if (body.task === 'extract' && body.media?.mime_type === 'application/pdf') {
      result = { text: pdfText }
    } else if (body.task === 'extract' && body.media?.mime_type === 'image/png') {
      result = { text: imageText, description: 'Fictional notice', notes: [] }
    } else if (body.task === 'extract' && body.url === link) {
      result = { text: article, publisher: 'Bridge Gazette', description: 'Closure notice', notes: [] }
    } else if (body.task === 'verify') {
      result = {
        sources: [
          { name: 'Ruth Adeyemi', status: 'found', evidence: 'Fixture notice quotes the council.',
            links: [{ title: 'Fixture council notice', url: link }] },
          { name: 'Tom Hale', status: 'not_found', evidence: 'No matching transport notice.', links: [] },
        ],
        claim: { status: 'supported', evidence: 'The fixture lists the closure.', links: [] },
      }
    }
    return route.fulfill({ json: result ? { ok: true, model: 'fixture', result } : { ok: false, reason: 'Unexpected fixture request' } })
  }

  const button = name => page.getByRole('button', { name, exact: true })
  const click = name => button(name).click()
  const label = name => page.getByLabel(name, { exact: true })
  const picker = page.locator('input[type="file"][accept*="json"]')
  const pdfPicker = page.locator('input[type="file"][accept*="pdf"]')
  const textBox = page.locator('.check-paste textarea')
  const report = page.locator('main .record')
  const rows = page.locator('.report-list ol > li')
  const title = name => page.locator('.check-header .case-name').filter({ hasText: name }).waitFor({ state: 'attached' })
  const menu = async name => {
    const more = page.locator('.more-menu:not([open]) > summary')
    if (await more.count()) await more.click()
    await click(name)
  }
  const start = async (name, initial = false) => {
    if (!initial) await menu('New case')
    await textBox.waitFor()
    const more = page.locator('.add-more:not([open]) > summary')
    if (await more.count()) await more.click()
    await label('Case name').fill(name)
  }
  const switchTo = async name => {
    await menu('Open cases')
    const shelf = page.getByRole('dialog', { name: 'Open cases' })
    await shelf.locator('.check-file-name').filter({ hasText: name }).click()
    await title(name)
  }
  const expectReport = async text => {
    await report.waitFor()
    // Exclude the rule tags, which are siblings of the verbatim sentences.
    const sentences = await report.locator('.sent').allTextContents()
    const compact = value => value.replace(/\s+/g, '')
    assert.equal(compact(sentences.join('')), compact(text))
  }

  await page.route(api, mock)
  try {
    await page.goto(new URL('/check/', origin).href)
    await start('Pasted reports', true)
    const media = name => page.getByRole('radio', { name, exact: true }).click()
    await page.getByRole('checkbox', { name: /several reports/ }).check()
    await textBox.fill(read('all-three-reports.txt'))
    await click('Read it')
    await title('Pasted reports')
    assert.equal(await rows.count(), 3)
    await rows.last().getByRole('button').click()
    await expectReport(read('03-relayed-only.txt'))

    await start('JSON import')
    await picker.setInputFiles({ name: 'reports.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) })
    await title(json.name)
    if (json.records.length > 1) {
      assert.equal(await rows.count(), json.records.length)
      await rows.last().getByRole('button').click()
    }
    const last = json.records.at(-1)
    await expectReport(typeof last === 'string' ? last : last.text)
    assert.equal(calls.length, 0, 'Pasted text and JSON must stay local')
    console.log('PASS Check · pasted reports and JSON import')

    await start('PDF intake')
    await media('File')
    assert.equal(await pdfPicker.count(), 1, 'Check must offer PDF intake')
    const pdf = readFileSync(join(dir, pdfName))
    await pdfPicker.setInputFiles(join(dir, pdfName))
    await click('Read it')
    await title('PDF intake')
    await expectReport(pdfText)
    assert.equal(calls[0].media.mime_type, 'application/pdf')
    assert(Buffer.from(calls[0].media.data, 'base64').equals(pdf), 'PDF upload changed the file')
    console.log('PASS Check · PDF upload and mocked extraction')

    await start('Image intake')
    await media('File')
    await page.locator('input[type="file"][accept*="image/png"]').setInputFiles(join(dir, 'fictional-post.png'))
    await click('Read it')
    await title('Image intake')
    await expectReport(imageText)
    assert(Buffer.from(calls.at(-1).media.data, 'base64').equals(png), 'Image upload changed the file')
    console.log('PASS Check · mocked image extraction')

    await start('Bridge notice')
    await media('Link')
    await label('Link to the report').fill(link)
    await click('Read it')
    await title('Bridge notice')
    await expectReport(article)
    assert.deepEqual(calls.at(-1), { task: 'extract', url: link })
    const marks = await report.locator('.tag').allTextContents()
    assert(marks.includes('NAMED'), 'No named source found in the linked article')
    await click('Check named sources on the web')
    await button('Check named sources on the web again').waitFor()
    const check = calls.at(-1)
    assert.equal(check.task, 'verify')
    assert.equal(check.claim, article.split('. ')[0] + '.')
    assert.deepEqual(check.sources.map(source => source.name), ['Ruth Adeyemi', 'Tom Hale'])
    assert.deepEqual(await report.locator('.tag').allTextContents(), marks)
    await page.getByText('Show the evidence', { exact: true }).click()
    const evidence = page.getByRole('link', { name: 'Fixture council notice' })
    assert.equal(await evidence.getAttribute('href'), link)
    await page.getByText('No matching transport notice.', { exact: true }).waitFor()

    await switchTo('Pasted reports')
    await rows.last().getByRole('button').click()
    await expectReport(read('03-relayed-only.txt'))
    assert.equal(await evidence.count(), 0, 'Verification leaked into the pasted case')
    await switchTo('Bridge notice')
    await page.reload()
    await title('Bridge notice')
    await expectReport(article)
    await page.getByText('Show the evidence', { exact: true }).click()
    await evidence.waitFor()
    await button('Check named sources on the web again').waitFor()
    assert.equal(calls.length, 4, 'Switching cases or reloading made another model request')
    console.log('PASS Check · mocked link and source verification, case isolation and reload')
  } finally {
    await page.unroute(api, mock)
  }
}
