import { stemAt, stemCurve, stemPath } from '../../src/planter/stem'
import type { Piece } from '../../src/types'

const D = Math.PI / 180
const piece = (dir: number, len: number, bend: number): Piece => ({
  art: 'x', role: 'bloom', kind: 'rose', x: 100, y: 50, dir, normals: [-90], len, rot: dir + 90, scale: 1, mirror: false,
  z: 0, delay: 0, group: 'arm', anchor: { s: 0, lateral: 0 }, bend,
})

test('stemAt runs from base to tip', () => {
  for (const [dir, len, bend] of [[-90, 60, 15], [-30, 40, -10], [170, 25, 6]]) {
    const p = piece(dir, len, bend)
    const a = stemAt(p, 0), b = stemAt(p, 1)
    expect(a.x).toBeCloseTo(100); expect(a.y).toBeCloseTo(50)
    expect(b.x).toBeCloseTo(100 + Math.cos(dir * D) * len); expect(b.y).toBeCloseTo(50 + Math.sin(dir * D) * len)
    expect(stemCurve(p).end).toEqual([b.x, b.y])
  }
})
test('the stem meets its head along dir', () => {
  for (const [dir, bend] of [[-90, 15], [-30, -12], [45, 9], [200, -4]]) {
    const turn = (((stemAt(piece(dir, 50, bend), 1).angle - dir) % 360) + 540) % 360 - 180
    expect(Math.abs(turn)).toBeLessThan(1e-9)
  }
})
test('bend bows the stem sideways, toward dir + 90', () => {
  const m = stemAt(piece(-90, 60, 15), .4) // up; +90 from up is +x
  expect(m.x).toBeGreaterThan(100)
  expect(stemAt(piece(-90, 60, 0), .4).x).toBeCloseTo(100)
})
test('stemPath is one cubic, numbers to 1 decimal', () => {
  const d = stemPath(piece(-90, 60, 15))
  expect(d).toMatch(/^M100 50C[-\d. ]+$/)
  for (const n of d.match(/-?\d+(?:\.\d+)?/g) ?? []) expect(n.split('.')[1]?.length ?? 0).toBeLessThanOrEqual(1)
})
