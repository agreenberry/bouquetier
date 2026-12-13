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
