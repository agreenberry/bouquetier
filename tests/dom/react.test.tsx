// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { __setLibraryLoader } from '../../src/bloom'
import { Bloom } from '../../src/react'
import { META } from '../fixtures/meta'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const symbols = META.map((m) => `<symbol id="${m.id}"></symbol>`).join('')
const lib = { library: { symbols, meta: META } }
const flush = async () => { await act(async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)) }) }

class FakeRO { constructor(_cb: () => void) {} observe() {} disconnect() {} unobserve() {} }
class FakeIO { observe() {} disconnect() {} unobserve() {} }

let host: HTMLElement, root: Root
beforeEach(() => {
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

test('changing an option updates in place without a second svg', async () => {
  await act(async () => { root.render(<Bloom seed="r" density={1} />) })
  await flush()
  const before = host.querySelector('svg.bq-frame')!
  expect(before).not.toBeNull()
  await act(async () => { root.render(<Bloom seed="r" density={2} />) })
  await flush()
  expect(host.querySelectorAll('svg.bq-frame')).toHaveLength(1)
  expect(host.querySelector('svg.bq-frame')).toBe(before)
})
