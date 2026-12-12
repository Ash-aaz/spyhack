import assert from 'node:assert/strict'

// A first-time user should be able to read the guide without hiding the work.
export async function checkDesktopInstructions(page, origin) {
  const button = name => page.getByRole('button', { name, exact: true })
  const trigger = page.locator('.desk-help > summary')
  const panel = page.locator('.desk-help > aside')
  const fit = async () => {
    await page.evaluate(() => document.fonts.ready)
    const main = await page.locator('main:visible').first().boundingBox()
    const guide = await panel.boundingBox()
    assert(main && guide && main.x + main.width <= guide.x + 1, 'Guide covers the workspace at ' + page.url())
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert(await panel.evaluate(node => node.scrollHeight <= node.clientHeight), 'Instructions below the fold at ' + page.url())
  }
  for (const desk of ['', 'response', 'registry', 'check']) {
    await page.goto(origin + (desk ? '/' + desk + '/' : '/'))
    await trigger.waitFor()
    assert(await panel.isHidden())
    await trigger.press('Enter')
    await panel.waitFor()
    assert.equal(await panel.getByRole('listitem').count(), 3)
    await fit()
    if (desk === 'registry') {
      await button('1 Add').click()
      await button('New case').waitFor()
      await button('2 Read').click()
      await button('Show the evidence').waitFor()
    } else if (desk) {
      const example = button('Try the example')
      assert(await example.evaluate(node => node.getBoundingClientRect().bottom <= innerHeight))
      await example.click()
      await button('Read').waitFor()
      assert.equal(await button('Read').getAttribute('aria-current'), 'step')
      await fit()
      await button('Decide').click()
      assert.equal(await button('Decide').getAttribute('aria-current'), 'step')
    }
    await fit()
    await button('Close instructions').click()
    assert(await panel.isHidden())
    assert(await trigger.evaluate(node => node === document.activeElement))
    await trigger.press('Enter')
    await button('Close instructions').press('Escape')
    assert(await panel.isHidden())
  }
}
