import { plant } from '../../src/planter/plant'
import { layoutSpecs } from '../../src/planter/layouts'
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
  for (const p of g.pieces) expect(p.anchor.s).toBeGreaterThanOrEqual(0)
})
test('zero and tiny sizes do not throw', () => {
  expect(plant({ seed: 'z' }, { width: 0, height: 300 }, META).pieces).toEqual([])
  expect(plant({ seed: 'z' }, { width: 300, height: -1 }, META).pieces).toEqual([])
  for (const layout of ['frame', 'corners', 'edge', 'crescent'] as const)
    expect(() => plant({ seed: 't', layout, overlap: 80 }, { width: 40, height: 30 }, META)).not.toThrow()
})
