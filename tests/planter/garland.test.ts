import { garland, KNOT_KINDS, TUCK_KINDS, type GarlandSpec } from '../../src/planter/garland'
import { MIN_OUT, outBy } from '../../src/planter/directions'
import { resolveOptions } from '../../src/planter/options'
import { outlineFor } from '../../src/planter/outline'
import { stemAt } from '../../src/planter/stem'
import { rngFrom } from '../../src/rng'
import type { BloomKind, BloomOptions } from '../../src/types'
import { META } from '../fixtures/meta'

const D = Math.PI / 180
const SIZE = { width: 800, height: 500 }
const outline = outlineFor('rect', SIZE)
const br = outline.corners.find(c => c.name === 'br')!
const spec: GarlandSpec = { corner: br.s, normals: br.normals, arms: [{ dir: -1, length: 250 }, { dir: 1, length: 150 }], t0: 0, knot: 1 }

function plantOne(seed: string, dials: BloomOptions) {
  const o = resolveOptions({ seed, ...dials }, META)
  return garland(rngFrom(seed), spec, outline, o, META, SIZE)
}

const MAX = { density: 1, wildness: 1, reach: 220, overlap: 40 }

// the brief's two dial sets, plus small reaches and a big size, where drawn art is longer than the reach allows
const DIALS: BloomOptions[] = [{}, MAX, { reach: 20 }, { reach: 60, size: 2 }, { reach: 0 }]

for (const seed of ['a', 'b', 'c']) for (const dials of DIALS) {
  describe(`seed ${seed}, dials ${JSON.stringify(dials)}`, () => {
    const o = resolveOptions({ seed, ...dials }, META)
    const pieces = plantOne(seed, dials)

    test('every stem starts on the box', () => {
      for (const p of pieces.filter(p => p.len > 0)) expect(outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
    })
    test('nothing points into the box', () => {
      for (const p of pieces.filter(p => p.role !== 'bed' && p.role !== 'fleck' && p.role !== 'leaf' && p.group !== 'tuck'))
        expect(outBy(p.dir, p.normals)).toBeGreaterThanOrEqual(((MIN_OUT as Record<string, number>)[p.role] ?? 0) - 1e-6)
    })
    test('tips stay within reach', () => {
      for (const p of pieces.filter(p => p.len > 0)) {
        const tx = p.x + Math.cos(p.dir * D) * p.len, ty = p.y + Math.sin(p.dir * D) * p.len
        expect(outline.outside(tx, ty)).toBeLessThanOrEqual(1.25 * o.reach + 1)
      }
    })
    test("filler heads don't grow with the dials", () => {
      for (const p of pieces.filter(p => p.kind === "queen anne's lace" || p.kind === "baby's breath")) expect(p.scale).toBe(o.size)
    })
    test('tucks are stemless heads of the tuck kinds; knots never hold tulips', () => {
      for (const p of pieces.filter(p => p.group === 'tuck')) { expect(TUCK_KINDS.has(p.kind as BloomKind)).toBe(true); expect(p.len).toBe(0) }
      expect(pieces.some(p => p.group === 'knot' && p.kind === 'tulip')).toBe(false)
      for (const p of pieces.filter(p => p.group === 'knot' && p.role === 'bloom')) expect(KNOT_KINDS.has(p.kind as BloomKind)).toBe(true)
    })
    test('every piece has real art, an anchor and finite numbers', () => {
      const ids = new Set(META.map(m => m.id))
      for (const p of pieces) {
        expect(ids.has(p.art)).toBe(true)
        for (const v of [p.x, p.y, p.dir, p.len, p.rot, p.scale, p.z, p.delay, p.anchor.s, p.anchor.lateral]) expect(Number.isFinite(v)).toBe(true)
      }
    })
    test('stemmed pieces are bent; the anchor puts the base back', () => {
      for (const p of pieces.filter(p => p.len > 0)) {
        expect(Math.abs(p.bend!)).toBeGreaterThanOrEqual(.18 * p.len - 1e-9)
        expect(Math.abs(p.bend!)).toBeLessThanOrEqual(.34 * p.len + 1e-9)
        const a = outline.at(p.anchor.s)
        expect(a.x + Math.cos(a.normal * D) * p.anchor.lateral).toBeCloseTo(p.x)
        expect(a.y + Math.sin(a.normal * D) * p.anchor.lateral).toBeCloseTo(p.y)
      }
    })
    test('stem leaves sit on a bloom stem', () => {
      const stems = pieces.filter(p => p.role === 'bloom' && p.len > 30)
      for (const l of pieces.filter(p => p.group === 'stem-leaf')) {
        const on = stems.some(s => { for (let t = .35; t <= .6001; t += .0005) { const q = stemAt(s, t); if (Math.hypot(q.x - l.x, q.y - l.y) < .5) return true } return false })
        expect(on).toBe(true)
      }
    })
    test('greenery and whole filler use the length rule', () => {
      for (const p of pieces.filter(p => p.role === 'greenery' || (p.role === 'filler' && !META.find(m => m.id === p.art)!.head))) {
        const m = META.find(m => m.id === p.art)!
        const r = p.scale / o.size
        expect(r).toBeGreaterThanOrEqual(.45 - 1e-9); expect(r).toBeLessThanOrEqual(1.15 + 1e-9)
        expect(p.len).toBeCloseTo(m.length! * p.scale)
      }
    })
  })
}

test('deterministic', () => expect(plantOne('a', {})).toEqual(plantOne('a', {})))
test('denser means more', () => expect(plantOne('a', { density: 1 }).length).toBeGreaterThan(plantOne('a', { density: 0 }).length))
test('the sun only turns side and three-quarter heads', () => {
  const a = plantOne('a', {}), b = plantOne('a', { sun: 'right' })
  expect(b.map(p => [p.x, p.y, p.dir, p.len])).toEqual(a.map(p => [p.x, p.y, p.dir, p.len]))
  let turned = 0
  b.forEach((p, i) => {
    if (!/-(side|three)-/.test(p.art)) expect(p.rot).toBe(a[i].rot)
    else { expect(Math.abs(p.rot - a[i].rot)).toBeLessThanOrEqual(40 + 1e-6); if (p.rot !== a[i].rot) turned++ }
  })
  expect(turned).toBeGreaterThan(0)
})
test('only the listed kinds appear', () => {
  const pieces = plantOne('a', { flowers: ['rose', 'fern'], density: 1, wildness: 1 })
  const kinds = new Set(pieces.map(p => p.kind))
  for (const k of kinds) expect(['rose', 'fern', 'bed', 'leaf', 'fleck']).toContain(k)
  expect(kinds.has('rose') && kinds.has('fern')).toBe(true)
})
test('a tulip-only mix plants no knot blooms and no tucks, and never throws', () => {
  const pieces = plantOne('a', { flowers: ['tulip'] })
  expect(pieces.some(p => p.group === 'tuck' || (p.group === 'knot' && p.role === 'bloom'))).toBe(false)
  expect(pieces.some(p => p.kind === 'tulip')).toBe(true)
})
test('bigger knots hold more blooms', () => {
  const o = resolveOptions({ seed: 'k' }, META)
  const knots = (knot: number) => garland(rngFrom('k'), { ...spec, knot }, outline, o, META, SIZE).filter(p => p.group === 'knot' && p.role === 'bloom').length
  expect(knots(2)).toBeGreaterThan(knots(1))
})
test('pieces own their normals', () => {
  const pieces = plantOne('a', { density: 1, wildness: 1 })
  expect(new Set(pieces.map(p => p.normals)).size).toBe(pieces.length)
})
