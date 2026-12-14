import { test, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import { TONE_CSS, GROW_CSS } from '../../src/style'

const html = `<!doctype html><html><head><style>body{margin:0;background:#fff}${TONE_CSS}${GROW_CSS}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60">
<defs><symbol id="s" overflow="visible"><g class="bq-pop"><rect class="bq-d" width="40" height="40"/></g></symbol></defs>
<g class="bq-grow">
<use href="#s" x="10" y="10" style="--bq-c:#d9879a;--d:0s"/>
<use href="#s" x="60" y="10" style="--bq-c:#d9879a;--d:100s"/>
</g></svg></body></html>`

function expectClose(got: number[], want: number[], tol: number) {
  want.forEach((w, i) => expect(Math.abs(got[i] - w), `channel ${i}: got ${got}, want ${want}`).toBeLessThanOrEqual(tol))
}

test('tone class recolours through <use>, per-use delay works', async ({ page }) => {
  await page.setContent(html)
  await page.waitForTimeout(1500)
  const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
  const px = (x: number, y: number) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)]
  // expected = color-mix(in oklab, #d9879a, #4a2634 45%) as computed by Chromium (canvas readback) = rgb(149,89,106)
  expectClose(px(30, 30), [149, 89, 106], 12)
  expectClose(px(80, 30), [255, 255, 255], 2) // still waiting: --d is 100s, so scale(0)
})

test('bq-wait pauses growth inside <use>; removing it lets it run', async ({ page }) => {
  // delay 0s, 0.6s pop: with bq-wait on the svg it must stay at scale(0), without it it grows in
  const waiting = html
    .replace('<svg ', '<svg class="bq-wait" ')
    .replace('--d:100s', '--d:0s')
  await page.setContent(waiting)
  await page.waitForTimeout(1500)
  const read = async () => {
    const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const i = (30 * png.width + 80) * 4
    return [...png.data.subarray(i, i + 3)]
  }
  expectClose(await read(), [255, 255, 255], 2)
  await page.evaluate(() => document.querySelector('svg')!.classList.remove('bq-wait'))
  await page.waitForTimeout(1500)
  expectClose(await read(), [149, 89, 106], 12)
})

const greenPage = (wrap: string) => `<!doctype html><html><head><style>body{margin:0}${TONE_CSS}</style></head><body>${wrap}
<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><defs><symbol id="l" overflow="visible"><rect id="r" class="bq-leaf" width="10" height="10"/></symbol></defs>
<g style="--bq-g-leaf:#3f7650"><use id="u" href="#l"/></g></svg>${wrap ? '</div>' : ''}</body></html>`

test('a green set reaches a shape through <use> as an inherited custom property', async ({ page }) => {
  await page.setContent(greenPage(''))
  const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
  expectClose([...png.data.subarray((5 * png.width + 5) * 4, (5 * png.width + 5) * 4 + 3)], [63, 118, 80], 2)
})
test("the user's own --bq-leaf still wins over the set", async ({ page }) => {
  await page.setContent(greenPage('<div style="--bq-leaf:#ff0000">'))
  const png = PNG.sync.read(await page.screenshot({ scale: 'css' }))
  expectClose([...png.data.subarray((5 * png.width + 5) * 4, (5 * png.width + 5) * 4 + 3)], [255, 0, 0], 2)
})
