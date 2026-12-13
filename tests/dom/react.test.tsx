// @vitest-environment happy-dom
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as bloomMod from '../../src/bloom'
import { __setLibraryLoader, type BloomHandle } from '../../src/bloom'
import { Bloom } from '../../src/react'
import { META } from '../fixtures/meta'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const symbols = META.map((m) => `<symbol id="${m.id}"></symbol>`).join('')
const lib = { library: { symbols, meta: META } }
const flush = async () => { await act(async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)) }) }

let ros: FakeRO[] = []
class FakeRO { disconnected = false; constructor(_cb: () => void) { ros.push(this) } observe() {} disconnect() { this.disconnected = true } unobserve() {} }
class FakeIO { observe() {} disconnect() {} unobserve() {} }

let host: HTMLElement, root: Root
beforeEach(() => {
  ros = []
  document.head.innerHTML = ''; document.body.innerHTML = ''
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  vi.stubGlobal('ResizeObserver', FakeRO)
  vi.stubGlobal('IntersectionObserver', FakeIO)
  __setLibraryLoader(async () => lib)
  Element.prototype.getBoundingClientRect = () => ({ width: 400, height: 300, x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, toJSON() {} }) as DOMRect
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

test('Bloom mounts a frame and cleans up', async () => {
  await act(async () => { root.render(<Bloom seed="r"><p>hi</p></Bloom>) })
  await flush()
  expect(host.querySelector('svg')).not.toBeNull()
  expect(host.textContent).toBe('hi')
  await act(async () => { root.unmount() })
  expect(document.querySelector('svg.bq-frame')).toBeNull()
})

test('renders the as element with className', async () => {
  await act(async () => { root.render(<Bloom as="section" className="x" seed="r" />) })
  const el = host.firstElementChild!
  expect(el.tagName).toBe('SECTION')
  expect(el.className).toContain('x')
})

test('changing an option calls update once with the new value, no second svg', async () => {
  const spy = vi.spyOn(bloomMod, 'bloom')
  await act(async () => { root.render(<Bloom seed="r" density={1} />) })
  await flush()
  const h = spy.mock.results[0].value as BloomHandle
  const upd = vi.spyOn(h, 'update')
  await act(async () => { root.render(<Bloom seed="r" density={2} />) })
  await flush()
  expect(upd).toHaveBeenCalledTimes(1)
  expect(upd.mock.calls[0][0]).toMatchObject({ density: 2 })
  expect(host.querySelectorAll('svg.bq-frame')).toHaveLength(1)
})

test('removing a prop re-blooms: one frame, same as a fresh bloom', async () => {
  await act(async () => { root.render(<Bloom seed="r" density={2} />) })
  await flush()
  await act(async () => { root.render(<Bloom seed="r" />) })
  await flush()
  expect(host.querySelectorAll('svg.bq-frame')).toHaveLength(1)
  const norm = (h: string) => h.replace(/bq\d+-/g, 'bqN-')
  const got = norm(host.querySelector('svg.bq-frame')!.innerHTML)
  const fresh = document.createElement('div'); document.body.appendChild(fresh)
  bloomMod.bloom(fresh, { seed: 'r' }); await flush()
  expect(got).toBe(norm(fresh.querySelector('svg.bq-frame')!.innerHTML))
})

test('changing as leaves one frame inside the new element', async () => {
  await act(async () => { root.render(<Bloom seed="r" />) })
  await flush()
  await act(async () => { root.render(<Bloom as="section" seed="r" />) })
  await flush()
  expect(host.querySelectorAll('svg.bq-frame')).toHaveLength(1)
  expect(host.querySelector('section svg.bq-frame')).not.toBeNull()
})

test('StrictMode yields one frame and one live observer', async () => {
  await act(async () => { root.render(<StrictMode><Bloom seed="r" /></StrictMode>) })
  await flush()
  expect(host.querySelectorAll('svg.bq-frame')).toHaveLength(1)
  expect(ros.filter((r) => !r.disconnected)).toHaveLength(1)
})
