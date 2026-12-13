// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { __setLibraryLoader, bloom } from '../../src/bloom'
import { plant } from '../../src/planter/plant'
import { META } from '../fixtures/meta'

const symbols = META.map((m) => `<symbol id="${m.id}"></symbol>`).join('')
const lib = { library: { symbols, meta: META } }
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
function box(w: number, h: number): HTMLElement {
  const el = document.createElement('div')
  sizes.set(el, { width: w, height: h })
  el.getBoundingClientRect = () => ({ ...sizes.get(el)!, x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, toJSON() {} }) as DOMRect
  document.body.appendChild(el)
  return el
}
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
