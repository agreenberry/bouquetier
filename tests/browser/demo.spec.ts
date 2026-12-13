import { test, expect } from '@playwright/test'

test('demo frames grow and never cover their content', async ({ page }) => {
  await page.goto('/bouquetier/')
  await page.waitForTimeout(3000)
  const cards = await page.locator('.card').all()
  expect(cards.length).toBe(4)
  for (const card of cards) {
    expect(await card.locator('svg use').count()).toBeGreaterThan(20)
    // the centre of the content is not covered: elementFromPoint at the card's centre is the content, not an svg child
    const hit = await card.evaluate((c) => {
      const r = c.getBoundingClientRect()
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('svg') ?? null
    })
    expect(hit).toBeNull()
  }
})
