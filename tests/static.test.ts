import { expect, test } from 'vitest'
import { toSVG } from '../src/static'

const size = { width: 800, height: 500 }

test('toSVG is standalone and carries only used symbols', () => {
  const s = toSVG({ seed: 'st' }, size)
  expect(s.startsWith('<svg')).toBe(true)
  expect(s).toContain('xmlns="http://www.w3.org/2000/svg"')
  expect(s).toContain('viewBox="0 0 800 500"')
  expect(s).toContain('.bq-b')
  const used = new Set([...s.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]))
  const defined = new Set([...s.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]))
  expect(used.size).toBeGreaterThan(0)
  expect(defined).toEqual(used)
  expect(s).not.toContain('bq-grow')
})

test('deterministic for a seed; different seeds get different clip ids', () => {
  expect(toSVG({ seed: 'a' }, size)).toBe(toSVG({ seed: 'a' }, size))
  const id = (s: string) => /<clipPath id="([^"]+)"/.exec(s)![1]
  expect(id(toSVG({ seed: 'a' }, size))).not.toBe(id(toSVG({ seed: 'b' }, size)))
  expect(toSVG({ seed: 'a' }, size, { id: 'mine' })).toContain('id="mine-clip"')
})

test('zero size gives a valid empty svg', () => {
  const s = toSVG({ seed: 'a' }, { width: 0, height: 100 })
  expect(s.startsWith('<svg')).toBe(true)
  expect(s.endsWith('</svg>')).toBe(true)
  expect(s).not.toContain('<use')
})

test('animate adds grow css and class', () => {
  const s = toSVG({ seed: 'a' }, size, { animate: true })
  expect(s).toContain('bq-grow')
  expect(s).toContain('@keyframes')
})

test('bleed widens the viewBox so the garland is inside it', () => {
  const s = toSVG({ seed: 'st' }, size, { bleed: true })
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(s)![1].split(' ').map(Number)
  expect(x).toBeLessThan(0)
  expect(w).toBe(800 - 2 * x)
  expect(h).toBe(500 - 2 * y)
  const pts = [...s.matchAll(/<use [^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)/g)].map((m) => [+m[1], +m[2]])
  expect(pts.length).toBeGreaterThan(0)
  for (const [px, py] of pts) {
    expect(px).toBeGreaterThanOrEqual(x); expect(px).toBeLessThanOrEqual(x + w)
    expect(py).toBeGreaterThanOrEqual(y); expect(py).toBeLessThanOrEqual(y + h)
  }
  expect(toSVG({ seed: 'st' }, size)).toContain('viewBox="0 0 800 500"')
})

// the greenery dial's element budgets, counted as scripts/measure.ts counts them: the frame's own DOM
// (<svg>, <clipPath> and the body), not the shared symbols or the stylesheet
test('greenery budgets: 1 stays within 440 elements, 0 within the default', () => {
  const count = (svg: string) => (svg.replace(/<symbol\b[\s\S]*?<\/symbol>/g, '').replace(/<style>[\s\S]*?<\/style>/, '').match(/<(?:path|use|g|svg|clipPath)\b/g) ?? []).length
  for (const seed of ['measure-4', 'measure-7']) { // the fullest frames at greenery 1 over measure's 20 seeds
    const at = (o: { greenery?: number }) => count(toSVG({ seed, ...o }, { width: 800, height: 500 }))
    expect(at({ greenery: 1 })).toBeLessThanOrEqual(440)
    expect(at({ greenery: 0 })).toBeLessThanOrEqual(at({}))
  }
})
