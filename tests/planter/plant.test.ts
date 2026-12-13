import { plant } from '../../src/planter/plant'
import { layoutSpecs } from '../../src/planter/layouts'
import { turnTo } from '../../src/planter/directions'
import { resolveOptions } from '../../src/planter/options'
import { outlineFor } from '../../src/planter/outline'
import { META } from '../fixtures/meta'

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
test('crescent is mirrored', () => {
  const g = plant({ seed: 'm', layout: 'crescent' }, SIZE, META)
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
  const g = plant({ seed: 'm', layout: 'crescent' }, SIZE, META)
  for (const p of g.pieces) {
    const pt = g.outline.at(p.anchor.s), n = pt.normal * Math.PI / 180
    expect(pt.x + Math.cos(n) * p.anchor.lateral).toBeCloseTo(p.x, 0)
    expect(pt.y + Math.sin(n) * p.anchor.lateral).toBeCloseTo(p.y, 0)
    if (p.len > 0) expect(g.outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
  }
})
test('crescent heads turn toward the sun on both halves', () => {
  const half = { l: [] as number[], r: [] as number[] }
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    const dry = plant({ seed, layout: 'crescent' }, SIZE, META).pieces
    const wet = plant({ seed, layout: 'crescent', sun: 'right' }, SIZE, META).pieces
    expect(wet.length).toBe(dry.length)
    // the sun never reorders anything: same seed, same z order
    wet.forEach((p, i) => {
      if (!/-(side|three)-/.test(p.art)) return
      ;(p.x < 400 ? half.l : half.r).push(turnTo(dry[i].rot, p.rot))
    })
  }
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  expect(half.l.length).toBeGreaterThan(5)
  expect(half.r.length).toBeGreaterThan(5)
  expect(mean(half.l)).toBeGreaterThan(0)
  expect(mean(half.r)).toBeGreaterThan(0)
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
