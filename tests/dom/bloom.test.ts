// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { __setLibraryLoader, bloom } from '../../src/bloom'
import { plant } from '../../src/planter/plant'
import { META } from '../fixtures/meta'

const symbols = META.map((m) => `<symbol id="${m.id}"></symbol>`).join('')
const lib = { library: { symbols, meta: META } }
// the planter loads with the art (src/engine.ts); load it once up front so flush() needn't wait on its first transform
beforeAll(async () => { await import('../../src/engine') })
const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)) }

let ros: FakeRO[] = []
let ios: FakeIO[] = []
class FakeRO {
  els: Element[] = []
  disconnected = false
  cb: () => void
  constructor(cb: () => void) { this.cb = cb; ros.push(this) }
  observe(e: Element) { this.els.push(e) }
  disconnect() { this.disconnected = true }
  unobserve() {}
}
class FakeIO {
  disconnected = false
  cb: (e: { isIntersecting: boolean }[]) => void
  constructor(cb: (e: { isIntersecting: boolean }[]) => void) { this.cb = cb; ios.push(this) }
  observe() {}
  disconnect() { this.disconnected = true }
  unobserve() {}
}
const sizes = new WeakMap<Element, { width: number; height: number }>()
// the frame fills the padding box, which clientWidth/clientHeight measure (transforms don't change them)
function box(w: number, h: number): HTMLElement {
  const el = document.createElement('div')
  sizes.set(el, { width: w, height: h })
  Object.defineProperty(el, 'clientWidth', { get: () => sizes.get(el)!.width })
  Object.defineProperty(el, 'clientHeight', { get: () => sizes.get(el)!.height })
  document.body.appendChild(el)
  return el
}
let clock = 0
function resize(el: HTMLElement, w: number, h: number) {
  sizes.set(el, { width: w, height: h })
  for (const ro of ros) if (ro.els.includes(el) && !ro.disconnected) ro.cb()
}
const hrefs = (el: Element) => [...el.querySelectorAll('use')].map((u) => u.getAttribute('href'))
const transforms = (el: Element) => [...el.querySelectorAll('use')].map((u) => u.getAttribute('transform'))

beforeEach(() => {
  ros = []; ios = []
  document.head.innerHTML = ''; document.body.innerHTML = ''
  vi.stubGlobal('ResizeObserver', FakeRO)
  vi.stubGlobal('IntersectionObserver', FakeIO)
  __setLibraryLoader(async () => lib)
  clock = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

test('mounts one aria-hidden svg and one sprite for two frames', async () => {
  const a = box(800, 500), b = box(400, 300); bloom(a, { seed: 'x' }); bloom(b, { seed: 'y' }); await flush()
  expect(document.querySelectorAll('#bq-sprite')).toHaveLength(1)
  expect(document.querySelectorAll('#bq-style')).toHaveLength(1)
  expect(a.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
  expect(a.querySelector('svg')!.getAttribute('class')).toContain('bq-frame')
  const ids = [...document.querySelectorAll('clipPath')].map((c) => c.id); expect(new Set(ids).size).toBe(ids.length)
  expect(ids).toHaveLength(2)
})

test('static element becomes relative; other positions untouched', async () => {
  const a = box(800, 500), b = box(800, 500); b.style.position = 'absolute'
  bloom(a, { seed: 'x' }); bloom(b, { seed: 'x' }); await flush()
  expect(a.style.position).toBe('relative'); expect(b.style.position).toBe('absolute')
})

test('zero-size element plants when it gets a size', async () => {
  const el = box(0, 0); bloom(el, { seed: 'z' }); await flush(); expect(el.querySelector('use')).toBeNull()
  resize(el, 600, 400); expect(el.querySelectorAll('use').length).toBeGreaterThan(0)
})

test('destroy before the art loads mounts nothing', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'd' }); h.destroy(); await flush()
  expect(el.querySelector('svg')).toBeNull()
})

test('update before load: last one wins', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'u' })
  h.update({ density: 0 }); h.update({ density: 1 }); await flush()
  expect(el.querySelectorAll('use')).toHaveLength(plant({ seed: 'u', density: 1 }, { width: 800, height: 500 }, META).pieces.length)
})

test("grow 'visible' waits for intersection", async () => {
  const el = box(800, 500); bloom(el, { seed: 'v', grow: 'visible' }); await flush()
  const svg = el.querySelector('svg')!
  expect(svg.getAttribute('class')).toContain('bq-wait'); expect(svg.getAttribute('class')).toContain('bq-grow')
  ios[0].cb([{ isIntersecting: true }])
  expect(svg.getAttribute('class')).not.toContain('bq-wait'); expect(ios[0].disconnected).toBe(true)
})

test('small resize re-places without re-planting', async () => {
  const el = box(800, 500); bloom(el, { seed: 's' }); await flush()
  ios[0].cb([{ isIntersecting: true }]); clock += 60_000 // seen, and long since grown
  const h0 = hrefs(el), t0 = transforms(el)
  resize(el, 800, 500); expect(transforms(el)).toEqual(t0) // initial RO callback is a no-op
  resize(el, 860, 540)
  expect(hrefs(el)).toEqual(h0); expect(transforms(el)).not.toEqual(t0)
  expect(el.querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 860 540')
  expect(el.querySelector('.bq-grow')).toBeNull()
})

test('large resize re-plants with the same seed', async () => {
  const el = box(800, 500); bloom(el, { seed: 'big' }); await flush()
  resize(el, 400, 250)
  const other = box(400, 250); bloom(other, { seed: 'big' }); await flush()
  expect(hrefs(el)).toEqual(hrefs(other)); expect(transforms(el)).toEqual(transforms(other))
})

test('library loader rejection warns once and mounts nothing', async () => {
  __setLibraryLoader(async () => { throw new Error('nope') })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const el = box(800, 500)
  expect(() => bloom(el, { seed: 'r' })).not.toThrow(); await flush()
  expect(warn).toHaveBeenCalledTimes(1); expect(el.querySelector('svg')).toBeNull()
})

test('destroy twice is fine; update/regrow after destroy do nothing', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'x' }); await flush()
  h.destroy(); expect(() => h.destroy()).not.toThrow()
  expect(el.querySelector('svg')).toBeNull(); expect(ros[0].disconnected).toBe(true)
  h.update({ density: 1 }); h.regrow(); await flush(); expect(el.querySelector('svg')).toBeNull()
})

test('grow false has no bq-grow; regrow adds it', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'g', grow: false }); await flush()
  expect(el.querySelector('.bq-grow')).toBeNull()
  h.regrow(); expect(el.querySelector('g.bq-grow')).not.toBeNull()
})

test('non-element and missing observers do not throw', async () => {
  expect(() => bloom(null as unknown as HTMLElement)).not.toThrow()
  vi.stubGlobal('ResizeObserver', undefined); vi.stubGlobal('IntersectionObserver', undefined)
  const el = box(800, 500)
  expect(() => bloom(el, { seed: 'n', grow: 'visible' })).not.toThrow(); await flush()
  expect(el.querySelectorAll('use').length).toBeGreaterThan(0)
  expect(el.querySelector('svg')!.getAttribute('class')).not.toContain('bq-wait')
})

test('gradual resize past 40% of the planted length re-plants', async () => {
  const el = box(400, 250); bloom(el, { seed: 'gr' }); await flush()
  for (const w of [440, 480, 520, 560, 570]) resize(el, w, 250 * (w / 400))
  const other = box(570, 356.25); bloom(other, { seed: 'gr' }); await flush()
  expect(transforms(el)).toEqual(transforms(other))
})

test('size to 0 clears; coming back re-mounts with the same seed', async () => {
  const el = box(800, 500); bloom(el, { seed: 'z0' }); await flush()
  const t0 = transforms(el)
  resize(el, 0, 0); expect(el.querySelector('use')).toBeNull()
  resize(el, 800, 500); expect(transforms(el)).toEqual(t0)
})

test('update at zero size then resize uses the new options', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'uz' }); await flush()
  resize(el, 0, 0); h.update({ density: 0 }); resize(el, 800, 500)
  expect(el.querySelectorAll('use')).toHaveLength(plant({ seed: 'uz', density: 0 }, { width: 800, height: 500 }, META).pieces.length)
})

test("update to grow 'visible' adds bq-wait and an observer; back to true removes it", async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'gv', grow: true }); await flush()
  h.update({ grow: 'visible' })
  expect(el.querySelector('svg')!.getAttribute('class')).toContain('bq-wait'); expect(ios).toHaveLength(1)
  h.update({ grow: true })
  expect(el.querySelector('svg')!.getAttribute('class')).not.toContain('bq-wait'); expect(ios[0].disconnected).toBe(true)
})

test('update({ seed: undefined }) keeps the seed', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'keep' }); await flush()
  const t0 = transforms(el); h.update({ seed: undefined }); expect(transforms(el)).toEqual(t0)
})

test('sprite and style removed by the page come back on update', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'sp' }); await flush()
  document.getElementById('bq-sprite')!.remove(); document.getElementById('bq-style')!.remove()
  h.update({ density: 1 })
  expect(document.querySelectorAll('#bq-sprite')).toHaveLength(1); expect(document.querySelectorAll('#bq-style')).toHaveLength(1)
})

test("grow defaults to 'visible': waits for an IntersectionObserver", async () => {
  const el = box(800, 500); bloom(el, { seed: 'dv' }); await flush()
  expect(el.querySelector('svg')!.getAttribute('class')).toContain('bq-wait'); expect(ios).toHaveLength(1)
})

const delays = (el: Element) => [...el.querySelectorAll('use')].filter((u) => /--d:/.test(u.getAttribute('style') ?? ''))

test('resize while still waiting keeps the growth animation', async () => {
  const el = box(800, 500); bloom(el, { seed: 'rw' }); await flush()
  resize(el, 860, 540)
  expect(el.querySelector('svg')!.getAttribute('class')).toContain('bq-grow'); expect(el.querySelector('svg')!.getAttribute('class')).toContain('bq-wait')
  expect(el.querySelector('g.bq-grow')).not.toBeNull(); expect(delays(el).length).toBeGreaterThan(0)
  resize(el, 400, 250) // a re-plant too
  expect(el.querySelector('g.bq-grow')).not.toBeNull(); expect(delays(el).length).toBeGreaterThan(0)
})

test('update while still waiting keeps the growth animation', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'uw' }); await flush()
  h.update({ density: 1 })
  expect(el.querySelector('g.bq-grow')).not.toBeNull(); expect(delays(el).length).toBeGreaterThan(0)
})

test('resize mid-growth keeps growing from where it was; after growth it does not animate', async () => {
  const el = box(800, 500); bloom(el, { seed: 'mg', grow: true }); await flush()
  const d0 = delays(el).map((u) => u.getAttribute('style'))
  clock += 500
  resize(el, 860, 540)
  expect(el.querySelector('g.bq-grow')).not.toBeNull()
  // the same delays, shifted back by the half second already grown
  const shifted = (st: string | null) => +/--d:(-?[\d.]+)s/.exec(st ?? '')![1]
  const now = delays(el).map((u) => shifted(u.getAttribute('style')))
  expect(now).toHaveLength(d0.length)
  now.forEach((d, i) => expect(Math.abs(d - (shifted(d0[i]) - .5))).toBeLessThanOrEqual(.1 + 1e-9)) // both rounded to .1s
  clock += 60_000
  resize(el, 800, 500)
  expect(el.querySelector('g.bq-grow')).toBeNull(); expect(delays(el)).toHaveLength(0)
})

test('growth starts when the frame is seen, so it is still growing just after', async () => {
  const el = box(800, 500); bloom(el, { seed: 'gs' }); await flush()
  clock += 60_000 // a long wait off screen
  ios[0].cb([{ isIntersecting: true }])
  clock += 200
  resize(el, 860, 540)
  expect(el.querySelector('g.bq-grow')).not.toBeNull(); expect(delays(el).length).toBeGreaterThan(0)
})

test('sizes by the padding box, ignoring transforms (a scale(0) entrance)', async () => {
  const el = box(800, 500)
  el.getBoundingClientRect = () => ({ width: 0, height: 0, x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, toJSON() {} }) as DOMRect
  bloom(el, { seed: 'tf' }); await flush()
  expect(el.querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 800 500')
})

test('an unsupported shape path warns once, however often it re-fits', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const el = box(800, 500); const h = bloom(el, { seed: 'w', shape: 'M0 0 Q 1 1' , palette: 'nope' }); await flush()
  resize(el, 860, 540); resize(el, 400, 250); resize(el, 800, 500); h.update({ density: 1 })
  expect(warn.mock.calls.filter((c) => /shape/.test(String(c[0])))).toHaveLength(1)
  expect(warn.mock.calls.filter((c) => /palette/.test(String(c[0])))).toHaveLength(1)
  expect(el.querySelectorAll('use').length).toBeGreaterThan(0)
})

test('bloom() loads the custom-shape parser itself, with the art', async () => {
  // fresh modules, so the parser the test setup registered is not there
  vi.resetModules()
  const outline = await import('../../src/planter/outline')
  const fresh = await import('../../src/bloom')
  fresh.__setLibraryLoader(async () => lib)
  const tri = 'M0 0 L100 0 L50 80 Z', size = { width: 800, height: 500 }
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(outline.outlineFor(tri, size).d).toMatch(/^M0 0H/) // a rect until the parser arrives
  fresh.bloom(box(800, 500), { seed: 'tri', shape: tri }); await flush()
  expect(outline.outlineFor(tri, size).d).not.toMatch(/^M0 0H/)
  expect(outline.outlineFor(tri, size).d).toMatch(/L/)
})

test('a failed art import is retried by the next bloom()', async () => {
  let fail = true
  __setLibraryLoader(async () => { if (fail) throw new Error('offline'); return lib })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const a = box(800, 500); bloom(a, { seed: 'f1' }); await flush()
  expect(a.querySelector('svg')).toBeNull()
  fail = false
  const b = box(800, 500); bloom(b, { seed: 'f2' }); await flush()
  expect(b.querySelectorAll('use').length).toBeGreaterThan(0)
})

test('two copies of the package on one page never share frame ids', async () => {
  // two fresh module instances, each with its own counter starting at 1
  vi.resetModules()
  const one = await import('../../src/bloom')
  vi.resetModules()
  const two = await import('../../src/bloom')
  expect(two.bloom).not.toBe(one.bloom)
  one.__setLibraryLoader(async () => lib); two.__setLibraryLoader(async () => lib)
  const a = box(800, 500), b = box(800, 500)
  one.bloom(a, { seed: 'c' }); two.bloom(b, { seed: 'c' }); await flush()
  const ids = [...document.querySelectorAll('clipPath')].map((c) => c.id)
  expect(ids).toHaveLength(2); expect(new Set(ids).size).toBe(2)
})

const greenIds = new Set(META.filter((m) => m.role === 'greenery').map((m) => '#' + m.id))
test('update({ greenery: 0 }) re-plants with fewer greens', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'gr' }); await flush()
  const greens = () => hrefs(el).filter((r) => greenIds.has(r!)).length
  const before = greens()
  h.update({ greenery: 0 })
  expect(greens()).toBeLessThan(before)
})

test("update({ greens: 'forest' }) sets the green set on the root <g>", async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'gf' }); await flush()
  h.update({ greens: 'forest' })
  expect(el.querySelector('svg > g')!.getAttribute('style')).toContain('--bq-g-leaf:#3f7650')
})
