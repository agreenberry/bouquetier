import { describe, expect, test } from 'vitest'
import { META } from '../fixtures/meta'
import { library } from '../../src/art/library'
import { plant } from '../../src/planter/plant'
import { layoutSpecs } from '../../src/planter/layouts'
import { stemCurve } from '../../src/planter/stem'
import { renderGarden } from '../../src/planter/render'
import { TONE_CSS } from '../../src/style'

const g = plant({ seed: 'r' }, { width: 800, height: 500 }, META)
const { defs, body } = renderGarden(g, META, { id: 'bq1', animate: true })
const count = (s: string) => (s.match(/<(path|use|g)\b/g) ?? []).length

describe('renderGarden', () => {
  test('a full frame stays under 400 elements', () => expect(count(body)).toBeLessThanOrEqual(400))
  test('real library frame stays under 400 elements', () => {
    const rg = plant({ seed: 'r' }, { width: 800, height: 500 }, library.meta)
    expect(count(renderGarden(rg, library.meta, { id: 'x', animate: true }).body)).toBeLessThanOrEqual(400)
  })
  test('clip keeps content clear, inset by overlap', () => {
    expect(defs).toContain('id="bq1-clip"')
    expect(defs).toContain('M20 20')
    expect(defs).toContain('evenodd')
  })
  test('tiny box, huge overlap: valid numbers, clamped inset', () => {
    const t = renderGarden(plant({ seed: 't', overlap: 200 }, { width: 120, height: 60 }, META), META, { id: 'bq2', animate: false })
    expect(t.defs + t.body).not.toMatch(/NaN|Infinity/)
    expect(t.body).not.toContain('bq-grow')
    expect(t.defs).toContain('M27 27')
  })
  test('no per-plant path data except stems', () => {
    for (const tag of body.match(/<path\b[^>]*>/g) ?? []) expect(tag).toContain('bq-line')
  })
  test('every use references known art', () => {
    const ids = new Set(META.map((m) => m.id))
    const hrefs = [...body.matchAll(/<use href="#([^"]+)"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(10)
    for (const h of hrefs) expect(ids.has(h)).toBe(true)
  })
  test('deterministic', () => {
    expect(renderGarden(plant({ seed: 'r' }, { width: 800, height: 500 }, META), META, { id: 'bq1', animate: true })).toEqual({ defs, body })
  })
  test('animate:false emits no --d', () => {
    expect(renderGarden(g, META, { id: 'bq1', animate: false }).body).not.toContain('--d')
  })
  test('escapes user strings', () => {
    const e = plant({ seed: 'e', flowers: [{ kind: 'rose', color: 'red" onload="x' }] }, { width: 400, height: 300 }, META)
    const r = renderGarden(e, META, { id: 'a"b<c', animate: true })
    expect(r.defs + r.body).not.toContain('onload="')
    expect(r.defs + r.body).not.toContain('a"b')
  })
  test('bloom heads sit at stem tips', () => {
    const p = g.pieces.find((q) => q.role === 'bloom' && q.len > 0 && q.group !== 'tuck')!
    const end = stemCurve(p).end
    const re = new RegExp(`<use href="#${p.art}" transform="translate\\(([-\\d.]+) ([-\\d.]+)\\)`)
    const found = [...body.matchAll(new RegExp(re, 'g'))].some((m) => Math.abs(+m[1] - end[0]) < 0.1 && Math.abs(+m[2] - end[1]) < 0.1)
    expect(found).toBe(true)
  })
  test('filler heads keep their scale at max dials', () => {
    const m = plant({ seed: 'f', size: 4, density: 1, wildness: 1, reach: 240 }, { width: 800, height: 500 }, META)
    const h = m.pieces.find((q) => q.role === 'filler' && META.find((a) => a.id === q.art)?.head && q.len > 0)
    expect(h).toBeDefined()
    expect(h!.scale).toBe(m.options.size)
    const r = renderGarden(m, META, { id: 'z', animate: false }).body
    expect(r).toContain(`scale(${h!.mirror ? '-' : ''}${+h!.scale.toFixed(3)} ${+h!.scale.toFixed(3)})`)
  })
  test('ids and colours are sanitised', () => {
    const e = plant({ seed: 'e', flowers: [{ kind: 'rose', color: 'red;}x{' }] }, { width: 400, height: 300 }, META)
    const r = renderGarden(e, META, { id: 'a b)c', animate: false })
    expect(r.defs).toContain('id="a-b-c-clip"')
    expect(r.body).toContain('url(#a-b-c-clip)')
    expect(r.body).not.toMatch(/--bq-c:[^"]*[;}{]x/)
  })
  test('budget holds across seeds (real library, headroom)', () => {
    let max = 0
    for (let i = 0; i < 20; i++) {
      const seed = i === 0 ? 'r' : 's' + i
      max = Math.max(max, count(renderGarden(plant({ seed }, { width: 800, height: 500 }, library.meta), library.meta, { id: 'x', animate: true }).body))
    }
    expect(max).toBeLessThanOrEqual(395)
  })
})

describe('leaf bed overlap', () => {
  for (const size of [0.5, 1, 2]) {
    test(`neighbouring arm beds overlap by ~15% (anchor.s projection tolerance 3%) at size ${size}`, () => {
      for (const seed of ['a', 'b', 'c', 'r', 'w8', 'w130']) {
        const gd = plant({ seed, size }, { width: 800, height: 500 }, library.meta)
        const w = (p: { art: string; scale: number }) => library.meta.find((m) => m.id === p.art)!.box[2] * p.scale
        // pairs along one arm only: a knot's beds (group 'knot') sit under its corner at random, and the far ends of two
        // arms face each other across the bare middle of a side, so neither is spaced like the arm's own beds
        const L = gd.outline.length
        const arms = layoutSpecs(gd.options, gd.outline).flatMap((sp) => sp.arms.map((a) => ({ c: sp.corner, ...a })))
        const along = (s: number, a: (typeof arms)[number]) => ((((s - a.c) * a.dir) % L) + L) % L
        let pairs = 0
        for (const arm of arms) {
          const beds = gd.pieces
            .filter((p) => p.role === 'bed' && p.group === 'bed' && along(p.anchor.s, arm) < arm.length + 20 + 1)
            .sort((a, b) => along(a.anchor.s, arm) - along(b.anchor.s, arm))
          for (let i = 1; i < beds.length; i++) {
            const ds = along(beds[i].anchor.s, arm) - along(beds[i - 1].anchor.s, arm)
            if (ds < 40 * size - 0.01 || ds > 52 * size + 0.01) continue
            pairs++
            expect(Math.max(w(beds[i - 1]), w(beds[i]))).toBeGreaterThanOrEqual(ds * 1.15 * 0.97)
          }
        }
        expect(pairs).toBeGreaterThan(5)
      }
    })
  }
})

describe('greens', () => {
  test('a named set puts its values on the root group', () => {
    const f = plant({ seed: 'r', greens: 'forest' }, { width: 800, height: 500 }, META)
    expect(renderGarden(f, META, { id: 'x', animate: false }).body).toMatch(/^<g clip-path="[^"]*" style="[^"]*--bq-g-leaf:#3f7650/)
  })
  test('defaults emit no --bq-g-', () => expect(body.split('>')[0]).not.toContain('--bq-g-'))
  test('green tokens read the user var, then the set, then garden', () => {
    expect(TONE_CSS).toContain('.bq-leaf{fill:var(--bq-leaf,var(--bq-g-leaf,#5f7f3f))}')
    expect(TONE_CSS).toContain('.bq-s-stem{stroke:var(--bq-stem,var(--bq-g-stem,#46572c))}')
    expect(TONE_CSS).toContain('.bq-ink{fill:var(--bq-ink,#3a2430)}')
  })
})

describe('layering', () => {
  const g = plant({ seed: 'layer' }, { width: 800, height: 500 }, library.meta)
  const body = renderGarden(g, library.meta, { id: 'l', animate: false }).body
  test('greenery lies behind every flower', () => {
    const green = new Set(g.pieces.filter((p) => p.role === 'greenery').map((p) => p.art))
    const bloom = new Set(g.pieces.filter((p) => p.role === 'bloom').map((p) => p.art))
    const uses = [...body.matchAll(/<use href="#([^"]+)"/g)].map((m) => m[1])
    const lastGreen = Math.max(...uses.map((u, i) => (green.has(u) ? i : -1)))
    const firstBloom = uses.findIndex((u) => bloom.has(u))
    expect(lastGreen).toBeLessThan(firstBloom)
  })
  test('stems are drawn only from where they leave the box, so none ends in view', () => {
    const starts = [...body.matchAll(/class="bq-line bq-s-stem"[^>]* d="M([-\d.]+) ([-\d.]+)C/g)].map((m) => [+m[1], +m[2]])
    expect(starts.length).toBeGreaterThan(20)
    for (const [x, y] of starts) expect(g.outline.signed(x, y)).toBeGreaterThanOrEqual(-0.2)
  })
})
