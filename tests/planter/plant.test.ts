import { plant } from '../../src/planter/plant'
import { layoutSpecs } from '../../src/planter/layouts'
import { resolveOptions } from '../../src/planter/options'
import { outlineFor } from '../../src/planter/outline'
import { META } from '../fixtures/meta'
import { MIN_OUT, outBy } from '../../src/planter/directions'
import type { BloomOptions } from '../../src/types'

const SIZE = { width: 800, height: 500 }

test('frame grows from the bottom up', () => {
  const g = plant({ seed: 'f' }, SIZE, META)
  const early = g.pieces.filter(p => p.delay < .5)
  expect(early.length).toBeGreaterThan(0)
  expect(early.every(p => p.y > 250)).toBe(true)
})
test('corners layout only plants near the chosen corners', () => {
  const g = plant({ seed: 'c', layout: 'corners', corners: ['tr'] }, SIZE, META)
  expect(g.pieces.length).toBeGreaterThan(0)
  expect(g.pieces.every(p => p.x > 300 || p.y < 200)).toBe(true)
})
test('edge layout stays on its edge', () => {
  const g = plant({ seed: 'e', layout: 'edge', edge: 'bottom' }, SIZE, META)
  expect(g.pieces.length).toBeGreaterThan(0)
  expect(g.pieces.every(p => p.y > 400)).toBe(true)
})
test('crescent grows each side on its own by default', () => {
  const g = plant({ seed: 'm', layout: 'crescent' }, SIZE, META)
  const left = g.pieces.filter(p => p.x < 400), right = g.pieces.filter(p => p.x > 400)
  expect(left.length).toBeGreaterThan(0); expect(right.length).toBeGreaterThan(0)
  const mirrorOf = new Set(left.map(p => `${p.art} ${(800 - p.x).toFixed(1)} ${p.y.toFixed(1)}`))
  expect(right.filter(p => mirrorOf.has(`${p.art} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)).length).toBeLessThan(right.length / 4)
})
test('symmetric: true mirrors the crescent', () => {
  const g = plant({ seed: 'm', layout: 'crescent', symmetric: true }, SIZE, META)
  const left = g.pieces.filter(p => p.x < 400).length, right = g.pieces.filter(p => p.x > 400).length
  expect(left).toBeGreaterThan(0)
  expect(left).toBe(right)
})
test('plant is fast', () => {
  const t = performance.now(); for (let i = 0; i < 20; i++) plant({ seed: 'p' + i }, SIZE, META)
  expect((performance.now() - t) / 20).toBeLessThan(10)
})
test('same seed gives identical pieces', () => {
  expect(plant({ seed: 'd' }, SIZE, META).pieces).toEqual(plant({ seed: 'd' }, SIZE, META).pieces)
})
test('pieces are sorted by z', () => {
  const z = plant({ seed: 'z' }, SIZE, META).pieces.map(p => p.z)
  expect(z).toEqual([...z].sort((a, b) => a - b))
})
test('oval and arch frames plant 4 garlands', () => {
  for (const shape of ['oval', 'arch'] as const) {
    const o = resolveOptions({ seed: 's', shape }, META)
    expect(layoutSpecs(o, outlineFor(shape, SIZE))).toHaveLength(4)
    expect(plant({ seed: 's', shape }, SIZE, META).pieces.length).toBeGreaterThan(0)
  }
})
test('first-listed corner is heavier', () => {
  let tr = 0, bl = 0
  for (const seed of ['a', 'b', 'c', 'd']) {
    const g = plant({ seed, layout: 'corners', corners: ['tr', 'bl'] }, SIZE, META)
    tr += g.pieces.filter(p => p.x > 400 && p.y < 250).length
    bl += g.pieces.filter(p => p.x < 400 && p.y > 250).length
  }
  expect(tr).toBeGreaterThan(bl)
})
test('crescent mirrors are consistent', () => {
  const g = plant({ seed: 'm', layout: 'crescent', symmetric: true }, SIZE, META)
  for (const p of g.pieces) {
    const pt = g.outline.at(p.anchor.s), n = pt.normal * Math.PI / 180
    expect(pt.x + Math.cos(n) * p.anchor.lateral).toBeCloseTo(p.x, 0)
    expect(pt.y + Math.sin(n) * p.anchor.lateral).toBeCloseTo(p.y, 0)
    if (p.len > 0) expect(g.outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
  }
})
test('crescent on an asymmetric custom shape plants both sides without mirroring', () => {
  const shape = 'M0 0 L800 0 L800 500 L200 500 Z'
  const g = plant({ seed: 'x', layout: 'crescent', shape }, SIZE, META)
  expect(g.pieces.filter(p => p.x < 400).length).toBeGreaterThan(0)
  expect(g.pieces.filter(p => p.x > 400).length).toBeGreaterThan(0)
  for (const p of g.pieces) if (p.len > 0) expect(g.outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
})
test('zero and tiny sizes do not throw', () => {
  expect(plant({ seed: 'z' }, { width: 0, height: 300 }, META).pieces).toEqual([])
  expect(plant({ seed: 'z' }, { width: 300, height: -1 }, META).pieces).toEqual([])
  for (const layout of ['frame', 'corners', 'edge', 'crescent'] as const)
    expect(() => plant({ seed: 't', layout, overlap: 80 }, { width: 40, height: 30 }, META)).not.toThrow()
})
test('fewer greens at greenery 0 than at 1, in every layout', () => {
  for (const layout of ['frame', 'corners', 'edge', 'crescent'] as const) {
    const greens = (greenery: number) => plant({ seed: 'g', layout, greenery }, SIZE, META).pieces.filter(p => p.role === 'greenery').length
    expect(greens(0)).toBeLessThan(greens(1))
  }
})

// Whole gardens keep the rules in tests/planter/directions.test.ts: every plant points out from the frame
// (within 90 - MIN_OUT of an edge normal), and nothing droops unless its edge faces down.
test('in every layout and shape, plants point out from the frame and hang only under it', () => {
  const D = Math.PI / 180
  const looks: BloomOptions[] = [
    { layout: 'frame' }, { layout: 'frame', shape: 'oval' }, { layout: 'frame', shape: 'arch' }, { layout: 'crescent' },
    { layout: 'corners', corners: ['tl', 'tr', 'bl', 'br'] },
    ...(['top', 'bottom', 'left', 'right'] as const).map(edge => ({ layout: 'edge' as const, edge })),
  ]
  for (const look of looks) for (let i = 0; i < 25; i++) for (const wildness of [.4, 1]) {
    const g = plant({ seed: `out${i}`, wildness, ...look }, SIZE, META)
    for (const p of g.pieces) {
      if ((p.role !== 'bloom' && p.role !== 'filler' && p.role !== 'greenery') || p.group === 'tuck') continue
      const where = `${JSON.stringify(look)} seed out${i}: ${p.kind} (${p.group}) points ${p.dir.toFixed(1)} from normals ${p.normals.map(n => n.toFixed(0))}`
      expect(outBy(p.dir, p.normals), where).toBeGreaterThanOrEqual(MIN_OUT[p.role] - 1e-6)
      const down = Math.max(...p.normals.map(n => Math.sin(n * D)))
      if (down <= .7) expect(Math.sin(p.dir * D), where).toBeLessThanOrEqual(Math.max(0, down) + 1e-6)
    }
  }
})
