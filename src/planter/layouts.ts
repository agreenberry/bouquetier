import type { Corner } from '../types.js'
import type { GarlandSpec } from './garland.js'
import type { Resolved } from './options.js'
import type { Outline } from './outline.js'

type Spot = { s: number; normals: number[] }
export const MIRRORED: ReadonlySet<string> = new Set(['rect', 'oval', 'arch'])
const NAMES: Corner[] = ['tl', 'tr', 'br', 'bl']

/** The outline's bounding box, from its corners and a sample of points. */
function bounds(outline: Outline) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const n = 64
  for (let i = 0; i < n; i++) {
    const p = outline.at((outline.length * i) / n)
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y)
  }
  for (const c of outline.corners) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y) }
  return { x0, y0, x1, y1 }
}

function cornerSpot(outline: Outline, name: Corner): Spot & { y: number } {
  const c = outline.corners.find((k) => k.name === name)
  if (c) return { s: c.s, normals: c.normals, y: c.y }
  const b = bounds(outline)
  const pr = outline.project(name.includes('l') ? b.x0 : b.x1, name.includes('t') ? b.y0 : b.y1)
  return { s: pr.s, normals: [outline.at(pr.s).normal], y: pr.y }
}

/** Outline distance from s to the next corner walking in `dir` (wrapping); length/4 when there is none. */
function edgeFrom(outline: Outline, s: number, dir: 1 | -1): number {
  const L = outline.length
  let best = Infinity
  for (const c of outline.corners) {
    const d = (((dir * (c.s - s)) % L) + L) % L
    if (d > 1e-6 && d < best) best = d
  }
  return best === Infinity ? L / 4 : best
}

const mid = (outline: Outline, edge: Resolved['edge']): number => {
  const b = bounds(outline), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
  const [x, y] = edge === 'top' ? [cx, b.y0] : edge === 'bottom' ? [cx, b.y1] : edge === 'left' ? [b.x0, cy] : [b.x1, cy]
  return outline.project(x, y).s
}

/**
 * Where the garlands grow. How far each arm reaches is fixed by the layout; density only packs more
 * into that range (see garland), never widens it.
 */
export function layoutSpecs(o: Resolved, outline: Outline): GarlandSpec[] {
  const arms = (s: number, k: number, boost = 1) =>
    ([1, -1] as const).map((dir) => ({ dir, length: edgeFrom(outline, s, dir) * k * boost }))

  if (o.layout === 'corners') {
    return o.corners.map((name, i) => {
      const sp = cornerSpot(outline, name)
      const first = i === 0
      return { corner: sp.s, normals: sp.normals, arms: arms(sp.s, .4, first ? 1.4 : 1), t0: i * .7, knot: first ? 1.3 : .8 }
    })
  }

  if (o.layout === 'edge') {
    const s = mid(outline, o.edge)
    const half = (edgeFrom(outline, s, 1) + edgeFrom(outline, s, -1)) / 2
    return [{ corner: s, normals: [outline.at(s).normal], arms: [{ dir: 1, length: half }, { dir: -1, length: half }], t0: 0, knot: .6 }]
  }

  if (o.layout === 'crescent') {
    const one = (side: 'left' | 'right') => {
      const s = mid(outline, side)
      const len = edgeFrom(outline, s, 1) + edgeFrom(outline, s, -1)
      const length = (len / 2) * .8
      return { corner: s, normals: [outline.at(s).normal], arms: [{ dir: 1 as const, length }, { dir: -1 as const, length }], t0: 0, knot: 1 }
    }
    // each side grows on its own; asked to be symmetric, a symmetric shape plants the left only and plant() mirrors it
    return o.symmetric && MIRRORED.has(o.shape) ? [one('left')] : [one('left'), one('right')]
  }

  // frame
  const spots = NAMES.map((name) => ({ name, ...cornerSpot(outline, name) }))
  const named = (n: Corner) => outline.corners.some((c) => c.name === n)
  const t0: Record<string, number> = {}
  if (named('bl') && named('br')) Object.assign(t0, { bl: 0, br: .15, tr: 1.3, tl: 1.45 })
  else [...spots].sort((a, b) => b.y - a.y).forEach((sp, i) => { t0[sp.name] = [0, .15, 1.3, 1.45][i] })
  return spots.map((sp) => ({
    corner: sp.s, normals: sp.normals, t0: t0[sp.name], knot: 1,
    arms: ([1, -1] as const).map((dir) => ({ dir, length: (edgeFrom(outline, sp.s, dir) / 2) * .775 })),
  }))
}
