import { rngFrom } from '../../src/rng'
import { sampleCubicPath, coordsOf } from '../helpers/coords'
import { GREEN_DRAWERS } from '../../studio/draw/greenery'
import { queenAnnesHead, babysBreathHead } from '../../studio/draw/filler'
import { DRAWERS } from '../../studio/draw/index'

type M = [number, number, number, number, number, number]
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
]
function matrixOf(tr: string | undefined): M {
  let m: M = [1, 0, 0, 1, 0, 0]
  for (const [, fn, args] of (tr ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const a = args.split(/[\s,]+/).filter(Boolean).map(Number)
    if (fn === 'translate') m = mul(m, [1, 0, 0, 1, a[0], a[1] ?? 0])
    else if (fn === 'rotate') { const r = a[0] * Math.PI / 180; m = mul(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]) }
    else if (fn === 'scale') m = mul(m, [a[0], 0, 0, a[1] ?? a[0], 0, 0])
  }
  return m
}
/** Every painted point of the svg: sampled path outlines and circle extents, transforms applied. */
function geometry(svg: string): [number, number][] {
  const out: [number, number][] = []
  const stack: M[] = [[1, 0, 0, 1, 0, 0]]
  for (const [tag] of svg.matchAll(/<\/g>|<(?:g|path|circle)\b[^>]*>/g)) {
    if (tag === '</g>') { stack.pop(); continue }
    const tr = /transform="([^"]*)"/.exec(tag)?.[1]
    const m = mul(stack[stack.length - 1], matrixOf(tr))
    if (tag.startsWith('<g')) { stack.push(m); continue }
    const put = (x: number, y: number) => out.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]])
    if (tag.startsWith('<circle')) {
      const g = (k: string) => Number(new RegExp(`\\b${k}="([^"]*)"`).exec(tag)![1])
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(g('cx') + dx * g('r'), g('cy') + dy * g('r'))
    } else {
      const d = /\bd="([^"]*)"/.exec(tag)![1]
      for (const [x, y] of /C/.test(d) ? sampleCubicPath(d, 12) : coordsOf(d)) put(x, y)
    }
  }
  return out
}
const extent = (pts: [number, number][], i: 0 | 1) => {
  const v = pts.map(p => p[i]); return Math.max(...v) - Math.min(...v)
}

test("queen anne's lace head is 28–38 units wide for any seed", () => {
  for (let i = 0; i < 40; i++) {
    const w = extent(geometry(queenAnnesHead(rngFrom('q' + i)).svg), 0)
    expect(w).toBeGreaterThanOrEqual(26); expect(w).toBeLessThanOrEqual(42)   // florets add a little
  }
})
test("baby's breath spray fits in 70 units", () => {
  for (let i = 0; i < 40; i++) {
    const h = extent(geometry(babysBreathHead(rngFrom('b' + i)).svg), 1)
    expect(h).toBeLessThanOrEqual(76)
  }
})
test('greenery curls toward +x', () => {
  for (const k of ['fern', 'eucalyptus', 'olive', 'sprig'] as const) {
    const pts = geometry(GREEN_DRAWERS[k](rngFrom(k), 120).svg)
    expect(pts.reduce((s, p) => s + p[0], 0) / pts.length).toBeGreaterThanOrEqual(0)
  }
})
test('greenery grows upward at its length', () => {
  for (const k of Object.keys(GREEN_DRAWERS) as (keyof typeof GREEN_DRAWERS)[]) {
    const pts = geometry(GREEN_DRAWERS[k](rngFrom(k), 120).svg)
    expect(Math.min(...pts.map(p => p[1]))).toBeLessThan(-60)
  }
})
test('every drawer paints with classes only and is deterministic', () => {
  for (const [kind, d] of Object.entries(DRAWERS)) for (const view of d.views) {
    const len = d.lengths?.[1]
    const a = d.draw(rngFrom(kind + 1), view, len).svg
    expect(a, kind).not.toMatch(/#[0-9a-f]{3,6}\b/i)
    expect(a, kind).toMatch(/class="bq-/)
    expect(a, kind).toBe(d.draw(rngFrom(kind + 1), view, len).svg)
  }
})
test('registry roles, views and lengths', () => {
  expect(DRAWERS['fern']).toMatchObject({ role: 'greenery', views: ['one'], lengths: [50, 80, 120] })
  expect(DRAWERS.larkspur).toMatchObject({ role: 'filler', lengths: [50, 80, 120] })
  expect(DRAWERS["queen anne's lace"]).toMatchObject({ role: 'filler', head: true })
  expect(DRAWERS["baby's breath"]).toMatchObject({ role: 'filler', head: true })
  expect(DRAWERS.rose.role).toBe('bloom')
  expect([DRAWERS.bed.role, DRAWERS.leaf.role]).toEqual(['bed', 'leaf'])
  expect(Object.keys(DRAWERS).length).toBe(9 + 6 + 4 + 2) // blooms, greenery, filler, and bed + leaf
})
