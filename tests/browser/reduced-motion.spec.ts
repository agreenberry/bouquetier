import { test, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import { TONE_CSS, GROW_CSS } from '../../src/style'

// a growing frame whose plants wait 100 s to pop (one through <use>, one in place): without reduced motion both are still scale(0)
const html = `<!doctype html><html><head><style>body{margin:0;background:#fff}${TONE_CSS}${GROW_CSS}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60">
<defs><symbol id="s" overflow="visible"><g class="bq-pop"><rect class="bq-d" width="40" height="40"/></g></symbol></defs>
<g class="bq-grow"><use href="#s" x="60" y="10" style="--bq-c:#d9879a;--d:100s"/><g id="direct" class="bq-pop" style="--d:100s"><rect class="bq-d" x="10" y="10" width="40" height="40" style="--bq-c:#d9879a"/></g></g>
</svg></body></html>`

async function pixel(page: import('@playwright/test').Page, x: number, y: number) {
  const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
  const i = (y * png.width + x) * 4
  return [...png.data.subarray(i, i + 3)]
}

test('reduced motion: a waiting plant is already in place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setContent(html)
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('direct')!).animationName)).toBe('none')
  for (const x of [30, 80]) {
    const px = await pixel(page, x, 30)
    expect(px.some((c) => c < 200), `x ${x}: got ${px}`).toBe(true) // painted, not white
  }
})

test('control: without reduced motion the same plant is still waiting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setContent(html)
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('direct')!).animationName)).toBe('bq-pop')
  expect(await pixel(page, 30, 30)).toEqual([255, 255, 255])
  expect(await pixel(page, 80, 30)).toEqual([255, 255, 255])
})

for (const motion of ['reduce', 'no-preference'] as const) {
  test(`demo stems in a frame, reduced motion ${motion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/bouquetier/')
    await page.locator('.card svg.bq-frame g.bq-grow path.bq-line').first().waitFor({ state: 'attached' })
    const names = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll('.card svg.bq-frame g.bq-grow path.bq-line')].map((p) => getComputedStyle(p).animationName))])
    expect(names).toEqual([motion === 'reduce' ? 'none' : 'bq-draw'])
  })
}
