import { garland, KNOT_KINDS, TUCK_KINDS, type GarlandSpec } from '../../src/planter/garland'
import { MIN_OUT, outBy } from '../../src/planter/directions'
import { resolveOptions } from '../../src/planter/options'
import { outlineFor } from '../../src/planter/outline'
import { stemAt } from '../../src/planter/stem'
import { rngFrom } from '../../src/rng'
import type { BloomKind, BloomOptions } from '../../src/types'
import { META } from '../fixtures/meta'
import { library } from '../../src/art/library'
import { stemCurve } from '../../src/planter/stem'
import { plant } from '../../src/planter/plant'
import { layoutSpecs } from '../../src/planter/layouts'
import { artDisc, artRim } from '../../src/planter/art'
import type { ArtMeta, Piece } from '../../src/types'

const D = Math.PI / 180
const SIZE = { width: 800, height: 500 }
const outline = outlineFor('rect', SIZE)
const br = outline.corners.find(c => c.name === 'br')!
const spec: GarlandSpec = { corner: br.s, normals: br.normals, arms: [{ dir: -1, length: 250 }, { dir: 1, length: 150 }], t0: 0, knot: 1 }

function plantOne(seed: string, dials: BloomOptions) {
  const o = resolveOptions({ seed, ...dials }, META)
  return garland(rngFrom(seed), spec, outline, o, META)
}

const MAX = { density: 1, wildness: 1, reach: 220, overlap: 40 }

// the brief's two dial sets, plus small reaches and a big size, where drawn art is longer than the reach allows,
// and both ends of the greenery dial
const DIALS: BloomOptions[] = [{}, MAX, { reach: 20 }, { reach: 60, size: 2 }, { reach: 0 }, { greenery: 0 }, { greenery: 1 }]

for (const seed of ['a', 'b', 'c']) for (const dials of DIALS) {
  describe(`seed ${seed}, dials ${JSON.stringify(dials)}`, () => {
    const o = resolveOptions({ seed, ...dials }, META)
    const pieces = plantOne(seed, dials)

    test('every stem starts on the box', () => {
      for (const p of pieces.filter(p => p.len > 0)) expect(outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
    })
    test('nothing points into the box', () => {
      for (const p of pieces.filter(p => p.role !== 'bed' && p.role !== 'fleck' && p.group !== 'tuck'))
        expect(outBy(p.dir, p.normals)).toBeGreaterThanOrEqual(((MIN_OUT as Record<string, number>)[p.role] ?? 0) - 1e-6)
    })
    test('tips stay within reach', () => {
      for (const p of pieces.filter(p => p.len > 0)) {
        const tx = p.x + Math.cos(p.dir * D) * p.len, ty = p.y + Math.sin(p.dir * D) * p.len
        expect(outline.outside(tx, ty)).toBeLessThanOrEqual(1.25 * o.reach + 1)
      }
    })
    test("filler heads don't grow with the dials", () => {
      for (const p of pieces.filter(p => p.kind === "queen anne's lace")) expect(p.scale).toBe(o.size)
      // baby's breath may shrink (to 3/4) to stand no taller than its neighbours, never grow
      for (const p of pieces.filter(p => p.kind === "baby's breath")) { expect(p.scale).toBeLessThanOrEqual(o.size); expect(p.scale).toBeGreaterThanOrEqual(.75 * o.size - 1e-9) }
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
test('density packs the same range: arms reach as far at any density', () => {
  for (const layout of ['frame', 'corners', 'crescent', 'edge'] as const) {
    const arms = (density: number) => layoutSpecs(resolveOptions({ layout, density }, META), outline).map(g => g.arms.map(a => a.length))
    expect(arms(1), layout).toEqual(arms(0))
  }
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
test('greenery shifts the balance from greens to blooms', () => {
  for (const seed of ['a', 'b', 'c']) {
    const count = (g: number) => { const p = plantOne(seed, { greenery: g }); return {
      green: p.filter(q => q.role === 'greenery' || q.role === 'leaf' || q.role === 'bed').length,
      tucks: p.filter(q => q.group === 'tuck').length } }
    const lo = count(0), mid = count(.5), hi = count(1)
    expect(lo.green).toBeLessThan(mid.green); expect(mid.green).toBeLessThan(hi.green)
    expect(lo.tucks).toBeGreaterThan(mid.tucks)
    expect(plantOne(seed, { greenery: 0 }).some(q => q.group === 'knot' && q.role === 'bed')).toBe(true) // the knot beds stay
    expect(plantOne(seed, { greenery: 1 }).some(q => q.group === 'bed' && q.role === 'bed')).toBe(true) // the arm's own beds
  }
})
test('greenery 0 with only greenery listed still fills the gaps with the bed', () => {
  const p = plantOne('a', { greenery: 0, flowers: ['fern'] })
  expect(p.filter(q => q.role === 'bed').length).toBeGreaterThan(3)
})
// (Stem bases no longer need covering: render.ts draws stems only outside the box, so no stem's end shows.)
test('greenery 0: the band of tucks tapers toward each arm end and stops near it (real library)', () => {
  const L = outline.length
  for (const seed of 'abcdefghij') {
    const pieces = garland(rngFrom(seed), spec, outline, resolveOptions({ seed, greenery: 0 }, library.meta), library.meta)
    for (const p of pieces.filter(q => q.group === 'tuck')) {
      // the arm it lies on: the one it is nearest the corner along
      let d = Infinity, arm = spec.arms[0]
      for (const a of spec.arms) { const da = (((a.dir * (p.anchor.s - spec.corner)) % L) + L) % L; if (da < d) { d = da; arm = a } }
      expect(d).toBeLessThanOrEqual(arm.length + 10)
      // past 85% of the arm no tuck is bigger than the arm-tuck curve allows at .85
      if (d >= .85 * arm.length) expect(p.scale).toBeLessThanOrEqual(.8 * (1 - .35 * .85) + 1e-9)
    }
  }
})
test('bigger knots hold more blooms', () => {
  const o = resolveOptions({ seed: 'k' }, META)
  const knots = (knot: number) => garland(rngFrom('k'), { ...spec, knot }, outline, o, META).filter(p => p.group === 'knot' && p.role === 'bloom').length
  expect(knots(2)).toBeGreaterThan(knots(1))
})
test('pieces own their normals', () => {
  const pieces = plantOne('a', { density: 1, wildness: 1 })
  expect(new Set(pieces.map(p => p.normals)).size).toBe(pieces.length)
})

/** Every corner of a piece's drawn art, transformed exactly as render.ts places it. */
function artCorners(p: Piece, m: ArtMeta): [number, number][] {
  const tuck = p.group === 'tuck'
  const stemmed = p.len > 0 && !tuck && (p.role === 'bloom' || (p.role === 'filler' && m.head === true))
  const [x, y] = stemmed ? stemCurve(p).end : [p.x, p.y]
  const s = p.role === 'bloom' && !tuck ? p.scale * 1.08 : p.scale
  const [bx, by, bw, bh] = m.box
  const [cx, cy] = tuck ? m.center : [0, 0]
  const r = p.rot * D, c = Math.cos(r), sn = Math.sin(r)
  return ([[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]] as [number, number][]).map(([u, v]) => {
    const lx = (u - cx) * s * (p.mirror ? -1 : 1), ly = (v - cy) * s
    return [x + lx * c - ly * sn, y + lx * sn + ly * c]
  })
}

// tucks are drawn whole, centred on their point, with no stem to shorten: a small reach must shrink or drop them
test('tucks stay within 1.25·reach at small reaches (real library boxes)', () => {
  const byId = new Map(library.meta.map(m => [m.id, m]))
  const over: string[] = []
  for (let i = 0; i < 40; i++) for (const reach of [20, 40, 60]) for (const layout of ['frame', 'corners'] as const) {
    const { pieces, outline } = plant({ seed: `t${i}`, reach, layout }, SIZE, library.meta)
    for (const p of pieces.filter(p => p.group === 'tuck')) {
      const far = Math.max(...artCorners(p, byId.get(p.art)!).map(([x, y]) => outline.outside(x, y)))
      if (far > 1.25 * reach + 2) over.push(`t${i} reach ${reach} ${layout}: ${p.art} ${far.toFixed(0)}`)
    }
  }
  expect(over).toEqual([])
})
describe('the drawn art stays within 1.25·reach (real library boxes)', () => {
  const byId = new Map(library.meta.map(m => [m.id, m]))
  const layouts: BloomOptions[] = [{ layout: 'frame' }, { layout: 'corners' }, { layout: 'edge' }, { layout: 'crescent' }, { layout: 'frame', shape: 'arch' }]
  for (const seed of ['a', 'b', 'c']) for (const dials of [{}, { density: 1, wildness: 1, reach: 240, overlap: 32 }, { reach: 60 }, { greenery: 0 }, { greenery: 1 }] as BloomOptions[]) for (const lay of layouts) {
    test(`seed ${seed}, dials ${JSON.stringify(dials)}, ${JSON.stringify(lay)}`, () => {
      const { pieces, options: o, outline } = plant({ seed, ...dials, ...lay }, SIZE, library.meta)
      const over: string[] = []
      for (const p of pieces) {
        const far = Math.max(...artCorners(p, byId.get(p.art)!).map(([x, y]) => outline.outside(x, y)))
        if (far > 1.25 * o.reach + 2) over.push(`${p.group} ${p.art} ${far.toFixed(0)}`)
      }
      expect(over).toEqual([])
    })
  }
})

// overlap sets pieces back rather than cropping them: no drawn art (its rounded box) reaches deeper into the box
describe('art reaches no deeper into the box than overlap (real library boxes)', () => {
  const byId = new Map(library.meta.map(m => [m.id, m]))
  for (const overlap of [0, 8, 20, 32]) for (const layout of ['frame', 'corners', 'crescent'] as const) {
    test(`overlap ${overlap}, ${layout}`, () => {
      const deep: string[] = []
      for (const seed of ['a', 'b', 'c']) {
        const { pieces, outline } = plant({ seed, overlap, layout, density: 1 }, SIZE, library.meta)
        for (const p of pieces) {
          const d = Math.max(...artRim(p, byId.get(p.art)!).map(([x, y]) => outline.depth(x, y)))
          if (d > overlap + 1) deep.push(`${seed} ${p.group} ${p.art} ${d.toFixed(1)}`)
        }
      }
      expect(deep).toEqual([])
    })
  }
})

test("baby's breath stands no taller than the plants beside it (real library)", () => {
  const byId = new Map(library.meta.map(m => [m.id, m]))
  let n = 0, over = 0
  for (let i = 0; i < 20; i++) {
    const g = plant({ seed: `bb${i}` }, SIZE, library.meta)
    const far = (p: Piece) => Math.max(...artCorners(p, byId.get(p.art)!).map(([x, y]) => g.outline.outside(x, y)))
    const grown = g.pieces.filter(p => p.role === 'bloom' || p.role === 'filler' || p.role === 'greenery')
    for (const p of grown.filter(p => p.kind === "baby's breath")) {
      n++
      const t = Math.max(0, ...grown.filter(q => q.kind !== "baby's breath" && Math.hypot(q.x - p.x, q.y - p.y) < 80).map(far))
      if (far(p) > t + 1) over++
    }
  }
  // the few left over sit where overlap won't let the stem shorten further
  expect(over / n).toBeLessThan(.08)
})

test('no stemless bloom lies alone: each overlaps a bed, greenery or a stemmed piece (real library)', () => {
  const byId = new Map(library.meta.map(m => [m.id, m]))
  for (const seed of ['a', 'b', 'c', 'd', 'e']) for (const layout of ['frame', 'corners', 'crescent'] as const) {
    const g = plant({ seed, layout }, SIZE, library.meta)
    const others = g.pieces.filter(p => p.group !== 'tuck' && p.role !== 'fleck')
    for (const t of g.pieces.filter(p => p.group === 'tuck')) {
      const m = byId.get(t.art)!, c = artDisc(t, m), rt = Math.min(m.box[2], m.box[3]) / 2 * t.scale
      const touches = others.some(q => {
        const qm = byId.get(q.art)!, pts = [...artRim(q, qm), [artDisc(q, qm).x, artDisc(q, qm).y]]
        if (q.len > 0 && q.group !== 'tuck') for (let k = 0; k <= 6; k++) { const a = stemAt(q, k / 6); pts.push([a.x, a.y]) }
        return pts.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < rt)
      })
      expect(touches, `${seed} ${layout} ${t.art} at ${t.x.toFixed(0)},${t.y.toFixed(0)}`).toBe(true)
    }
  }
})

test('at a sharp corner the knot blooms grow out diagonally, off a short diagonal baseline', () => {
  const diag = Math.atan2(br.normals.reduce((t, n) => t + Math.sin(n * D), 0), br.normals.reduce((t, n) => t + Math.cos(n * D), 0)) / D
  for (const seed of ['a', 'b', 'c']) {
    const knot = plantOne(seed, {}).filter(p => p.group === 'knot' && p.role === 'bloom')
    expect(knot.length).toBeGreaterThan(2)
    // straight out (within STRAY) from the diagonal, give or take a little push for overlap
    for (const p of knot) expect(Math.abs(((p.dir - diag + 540) % 360) - 180)).toBeLessThanOrEqual(25)
  }
})
