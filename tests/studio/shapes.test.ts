import { rngFrom } from '../../src/rng'
import { P, PG, line } from '../../studio/draw/paint'
import { smooth, petal } from '../../studio/draw/shapes'
import { coordsOf } from '../helpers/coords'

test('smooth never overshoots the points it smooths', () => {
  const pts: [number, number][] = [[0,0],[10,-30],[20,0],[10,8]]
  // control points sit within one handle length (0.36 x segment) of the data, so allow 1.5
  const xs = coordsOf(smooth(pts))
  expect(Math.min(...xs.map(p=>p[0]))).toBeGreaterThanOrEqual(-1.5)
  expect(Math.max(...xs.map(p=>p[1]))).toBeLessThanOrEqual(8.5)
})
test('paint helpers emit classes, never colours', () => {
  const out = P('M0 0', 'd', .9) + PG('M0 0', 'l') + line('M0 0', 1, 'stem')
  expect(out).not.toMatch(/#[0-9a-f]{3,6}/i)
  expect(out).toContain('class="bq-d"'); expect(out).toContain('bq-gap'); expect(out).toContain('bq-s-stem')
})
test('same rng seed, same petal', () => expect(petal(rngFrom('a'), 20, 8)).toBe(petal(rngFrom('a'), 20, 8)))
