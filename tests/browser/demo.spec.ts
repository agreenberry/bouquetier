import { test, expect } from '@playwright/test'

test('demo frames grow and never cover their content', async ({ page }) => {
  await page.goto('/bouquetier/')
  await page.waitForTimeout(3000)
  const cards = await page.locator('.card').all()
  expect(cards.length).toBe(4)
  for (const card of cards) {
    await card.scrollIntoViewIfNeeded()
    expect(await card.locator('svg use').count()).toBeGreaterThan(20)
    // the centre of the card is its content, not the frame: the hit element is inside the card and not inside an svg
    const hit = await card.evaluate((c) => {
      const r = c.getBoundingClientRect()
      const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return { found: !!el, inside: !!el && c.contains(el), inSvg: !!el?.closest('svg') }
    })
    expect(hit).toEqual({ found: true, inside: true, inSvg: false })
  }
})

test('planter stems are unfilled lines', async ({ page }) => {
  await page.goto('/bouquetier/')
  await page.waitForTimeout(1500)
  const paths = page.locator('.card svg path.bq-line')
  expect(await paths.count()).toBeGreaterThan(5)
  const fills = await paths.evaluateAll((ps) => [...new Set(ps.map((p) => getComputedStyle(p).fill))])
  expect(fills).toEqual(['none'])
})

test('greens select recolours the frames', async ({ page }) => {
  await page.goto('/bouquetier/')
  await page.waitForTimeout(1500)
  await page.selectOption('select[name=greens]', 'forest')
  const style = await page.locator('.card svg g[clip-path]').first().getAttribute('style')
  expect(style).toContain('--bq-g-leaf:#3f7650')
})

test('custom palette shows four colour inputs', async ({ page }) => {
  await page.goto('/bouquetier/')
  const pickers = page.locator('#palette-colors input[type=color]')
  await expect(pickers.first()).toBeHidden()
  await page.selectOption('select[name=palette]', 'custom')
  await expect(pickers).toHaveCount(4)
  await expect(pickers.first()).toBeVisible()
  await expect(page.locator('#greens-color')).toBeHidden()
  await page.selectOption('select[name=greens]', 'custom')
  await expect(page.locator('#greens-color')).toBeVisible()
})
