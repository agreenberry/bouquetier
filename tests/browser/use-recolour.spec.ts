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
