import { test, expect, type Page } from '@playwright/test'

async function open(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })
  await page.goto('/bouquetier/')
  return errors
}

const code = (page: Page) => page.locator('#code').innerText()

test('every frame on the page grows and never covers its content', async ({ page }) => {
  const errors = await open(page)
  const targets = await page.locator('#hero, #pg-box, .ex .target:not(.svg-host)').all()
  expect(targets.length).toBe(8)
  for (const t of targets) {
    await t.scrollIntoViewIfNeeded()
    await expect.poll(() => t.locator('svg use').count(), { timeout: 5000 }).toBeGreaterThan(15)
    // the centre of each box is its content, not the frame
    const hit = await t.evaluate((c) => {
      const r = c.getBoundingClientRect()
      const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return { inside: !!el && c.contains(el), inSvg: !!el?.closest('svg') }
    })
    expect(hit).toEqual({ inside: true, inSvg: false })
  }
  expect(errors).toEqual([])
})

test('the static example draws an image that holds the whole garden', async ({ page }) => {
  await open(page)
  const img = page.locator('.svg-host img')
  await img.scrollIntoViewIfNeeded()
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
  const [host, pic] = await Promise.all([page.locator('.svg-host').boundingBox(), img.boundingBox()])
  expect(pic!.width).toBeGreaterThan(host!.width + 100)
})

test('planter stems are unfilled lines', async ({ page }) => {
  await open(page)
  const paths = page.locator('#pg-box svg path.bq-line')
  await expect.poll(() => paths.count()).toBeGreaterThan(5)
  const fills = await paths.evaluateAll((ps) => [...new Set(ps.map((p) => getComputedStyle(p).fill))])
  expect(fills).toEqual(['none'])
})

test('the playground code follows the controls', async ({ page }) => {
  await open(page)
  await expect.poll(() => code(page)).toContain("import { bloom } from 'bouquetier'")
  expect(await code(page)).not.toContain('layout')

  await page.locator('label:has(input[name=layout][value=corners])').click()
  await page.locator('label:has(input[name=corner][value=tr])').click()
  await expect.poll(() => code(page)).toContain("corners: ['tl', 'tr', 'br']")
  await expect(page.locator('[data-when=edge]')).toBeHidden()

  await page.locator('label:has(input[name=flower][value="baby\'s breath"])').click()
  await expect.poll(() => code(page)).toContain(`flowers: ["baby's breath"]`)

  await page.getByRole('tab', { name: 'React' }).click()
  await expect.poll(() => code(page)).toContain('layout="corners"')
  await page.getByRole('tab', { name: 'Static SVG' }).click()
  await expect.poll(() => code(page)).toMatch(/\{ width: \d+, height: \d+ \}/)
})

test('dragging the handle resizes the box, and the frame re-fits', async ({ page }) => {
  await open(page)
  const box = page.locator('#pg-box')
  await box.scrollIntoViewIfNeeded()
  await expect.poll(() => box.locator('svg use').count()).toBeGreaterThan(15)
  const before = (await box.boundingBox())!
  const h = (await page.locator('#handle').boundingBox())!
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2)
  await page.mouse.down()
  await page.mouse.move(h.x + h.width / 2 + 40, h.y + h.height / 2 + 30, { steps: 5 })
  await page.mouse.up()
  const after = (await box.boundingBox())!
  expect(after.width).toBeGreaterThan(before.width + 60)
  expect(after.height).toBeGreaterThan(before.height + 40)
  await expect.poll(() => box.locator(':scope > svg').getAttribute('viewBox')).toContain(`${Math.round(after.width - 2)}`)
})

test('greens select recolours the frame', async ({ page }) => {
  await open(page)
  await page.selectOption('select[name=greens]', 'forest')
  await expect.poll(() => page.locator('#pg-box svg g[clip-path]').first().getAttribute('style')).toContain('--bq-g-leaf:#3f7650')
})

test('custom palette and greens show their colour inputs', async ({ page }) => {
  await open(page)
  const pickers = page.locator('#palette-colors input[type=color]')
  await expect(pickers.first()).toBeHidden()
  await page.selectOption('select[name=palette]', 'custom')
  await expect(pickers).toHaveCount(4)
  await expect(pickers.first()).toBeVisible()
  await expect(page.locator('#greens-color')).toBeHidden()
  await page.selectOption('select[name=greens]', 'custom')
  await expect(page.locator('#greens-color')).toBeVisible()
})

test('a custom path shape is used without warnings', async ({ page }) => {
  const errors = await open(page)
  await page.locator('label:has(input[name=shape][value=path])').click()
  await expect(page.locator('textarea[name=path]')).toBeVisible()
  await expect.poll(() => code(page)).toContain("shape: 'M50 92")
  await page.waitForTimeout(500)
  expect(errors).toEqual([])
})

test('an example opens in the playground', async ({ page }) => {
  await open(page)
  const ex = page.locator('.ex', { hasText: 'A single kind' })
  await ex.getByRole('button', { name: 'open in playground' }).click()
  await expect(page.locator('input[name=seed]')).toHaveValue('rose-4')
  await expect.poll(() => code(page)).toContain("flowers: [{ kind: 'rose', color: '#b8344f' }, 'eucalyptus', \"baby's breath\"]")
  await expect(page.locator('input[name=corner][value=tl]')).toBeChecked()
  await expect(page.locator('input[name=corner][value=br]')).not.toBeChecked()
})

test('the flower gallery shows every kind and can plant one', async ({ page }) => {
  await open(page)
  const cards = page.locator('.fcard')
  await expect(cards).toHaveCount(19)
  await cards.filter({ hasText: "'peony'" }).getByRole('button').click()
  await expect(page.locator('input[name=flower][value=peony]')).toBeChecked()
  await expect.poll(() => code(page)).toContain("flowers: ['peony']")
})
