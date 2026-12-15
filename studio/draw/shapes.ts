import type { Rng } from '../../src/rng'
import { f, G, P, type Fixed } from './paint'

export type Pt = [number, number]
const D = Math.PI / 180

/** Closed, non-overshooting Catmull-Rom through the points (handle factor 0.36). */
export function smooth(pts: Pt[]): string {
  const n = pts.length
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  const unit = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    return [dx / l, dy / l]
  }
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.36
    const t1 = unit(p0, p2), t2 = unit(p1, p3)
    d += `C${f(p1[0] + t1[0] * seg)} ${f(p1[1] + t1[1] * seg)} ${f(p2[0] - t2[0] * seg)} ${f(p2[1] - t2[1] * seg)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + 'Z'
}

export type PetalOpts = {
  belly?: number; wobble?: number; bend?: number; asym?: number
  tip?: 'round' | 'point' | 'teeth' | 'ruffle'; n?: number; wedge?: boolean
}

export function petal(rng: Rng, len: number, wid: number, o: PetalOpts = {}): string {
  const { belly = 1, wobble = 0.08, bend = 0, asym = 0, tip = 'round', n = 6, wedge = false } = o
  const right: Pt[] = [], left: Pt[] = []
  for (let i = 1; i < n; i++) {
    const t = i / n, tt = Math.pow(t, belly)
    let w = wedge ? wid * (0.12 + 0.88 * Math.pow(t, 0.55)) : wid * Math.pow(Math.sin(Math.PI * tt), 0.85)
    if (tip === 'point') w *= Math.max(0.2, Math.min(1, (1 - t) * 2.6))
    const y = -len * t, x0 = bend * t * t * len
    right.push([x0 + w * (1 + asym) + rng.range(-wobble, wobble) * wid, y + rng.range(-0.6, 0.6)])
    left.push([x0 - w * (1 - asym) + rng.range(-wobble, wobble) * wid, y + rng.range(-0.6, 0.6)])
  }
  const top: Pt[] = [], tx = bend * len
  if (tip === 'teeth') {
    const tw = wid * 0.92
    top.push([tx + tw * 0.9, -len * 0.97], [tx + tw * 0.45, -len * 1.02], [tx + tw * 0.15, -len * 0.95], [tx - tw * 0.2, -len * 1.03], [tx - tw * 0.5, -len * 0.95], [tx - tw * 0.85, -len * 0.99])
  } else if (tip === 'ruffle') {
    const tw = wid * 0.62
    for (let k = 0; k <= 3; k++) top.push([tx + tw - (2 * tw * k) / 3, -len * (1 + (k % 2 ? -0.035 : 0.01) + rng.range(-0.015, 0.015))])
  } else if (tip === 'point') top.push([tx + wid * 0.12, -len * 0.99], [tx - wid * 0.12, -len * 0.99])
  else top.push([tx + rng.range(-0.1, 0.1) * wid, -len * 1.01])
  return smooth([[0, 0], ...right, ...top, ...left.reverse()])
}

export function crescent(rng: Rng, rx: number, ryOuter: number, ryInner: number, wob = 0.06): string {
  const out: Pt[] = [], inn: Pt[] = [], n = 10
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n)
    out.push([Math.cos(a) * rx * (1 + rng.range(-wob, wob)), -Math.sin(a) * ryOuter * (1 + rng.range(-wob, wob))])
  }
  for (let i = n - 1; i >= 1; i--) {
    const a = Math.PI * (i / n)
    inn.push([Math.cos(a) * rx * 0.92, -Math.sin(a) * ryInner])
  }
  return smooth([...out, ...inn])
}

export function blob(rng: Rng, rx: number, ry: number, wob = 0.12, n = 9): string {
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.15, 0.15), k = 1 + rng.range(-wob, wob)
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k])
  }
  return smooth(pts)
}

export type Curve = { pt: (t: number) => Pt; ang: (t: number) => number; d: string; end: Pt }

/** A gentle stem from (0,0) upward, with helpers to find points and directions along it. */
export function curve(len: number, bend: number, sway = 0): Curve {
  const C1: Pt = [bend * 0.1 + sway, -len * 0.33], C2: Pt = [bend * 0.65 - sway * 0.7, -len * 0.68], E: Pt = [bend, -len]
  const pt = (t: number): Pt => {
    const u = 1 - t
    return [3 * u * u * t * C1[0] + 3 * u * t * t * C2[0] + t * t * t * E[0], 3 * u * u * t * C1[1] + 3 * u * t * t * C2[1] + t * t * t * E[1]]
  }
  const ang = (t: number): number => {
    const u = 1 - t
    return Math.atan2(
      3 * u * u * C1[1] + 6 * u * t * (C2[1] - C1[1]) + 3 * t * t * (E[1] - C2[1]),
      3 * u * u * C1[0] + 6 * u * t * (C2[0] - C1[0]) + 3 * t * t * (E[0] - C2[0]),
    ) / D
  }
  return { pt, ang, d: `M0 0C${f(C1[0])} ${f(C1[1])} ${f(C2[0])} ${f(C2[1])} ${f(E[0])} ${f(E[1])}`, end: E }
}

/** Place a leaf (drawn pointing up) at a point, angled off the stem direction. */
export const at = (p: Pt, deg: number, inner: string): string =>
  G(`translate(${f(p[0])} ${f(p[1])}) rotate(${f(deg + 90)})`, inner)

/** Hand-shaped outlines: nudge points a little. */
export const J = (rng: Rng, pts: Pt[], j = 1.1, sx = 1): Pt[] =>
  pts.map(([x, y]) => [x * sx + rng.range(-j, j), y + rng.range(-j, j)])
export const S = (rng: Rng, pts: Pt[], j?: number, sx?: number): string => smooth(J(rng, pts, j, sx))

/** A spoon-shaped petal: narrow at the base, round at the end. */
export function spoon(rng: Rng, len: number, wid: number, j = 0.5): string {
  const w = wid / 2
  return S(rng, [[0, 0], [w * 0.45, -len * 0.18], [w * 0.85, -len * 0.45], [w, -len * 0.7], [w * 0.78, -len * 0.92], [w * 0.32, -len * 1.02], [-w * 0.32, -len * 1.02], [-w * 0.78, -len * 0.92], [-w, -len * 0.7], [-w * 0.85, -len * 0.45], [-w * 0.45, -len * 0.18]], j)
}

/** An irregular, rounded petal fragment, base at (0,0), growing toward -y. */
export function frag(rng: Rng, w: number, h: number, j = 0.7): string {
  return S(rng, [[0, 0], [w * 0.5, -h * 0.2], [w * 0.55, -h * 0.68], [w * 0.2, -h], [-w * 0.25, -h * 0.95], [-w * 0.55, -h * 0.6], [-w * 0.45, -h * 0.15]], j)
}

/** A soft star: alternating long and short radii, smoothed into rounded lobes. */
export function softStar(rng: Rng, r: number, k = 6, inner = 0.55): string {
  const pts: Pt[] = []
  for (let i = 0; i < k * 2; i++) {
    const a = (i * Math.PI) / k + rng.range(-0.08, 0.08), rr = (i % 2 ? r * inner : r) * rng.range(0.9, 1.1)
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
  }
  return smooth(pts)
}

export function leaf(rng: Rng, len: number, fill: Fixed = 'leaf', wid = 0.2): string {
  return P(petal(rng, len, len * wid, { belly: 1.15, tip: 'point', bend: rng.range(-0.2, 0.2), wobble: 0.1 }), fill, 0.85)
}

/**
 * A ruffled petal, base at (0,0), growing toward −y: a narrow claw that opens into a broad,
 * scalloped top edge of `lobes` soft lobes (the frilly rim of a peony or carnation petal).
 */
export function ruffle(rng: Rng, w: number, h: number, lobes = 3): Pt[] {
  const hw = w / 2, pts: Pt[] = [[0, 0], [hw * 0.45, -h * 0.2], [hw * 0.95, -h * 0.58]]
  const n = lobes * 2
  for (let k = 0; k <= n; k++) {
    const u = k / n, x = hw * (1 - 2 * u) * (k === 0 || k === n ? 1 : 0.96)
    const arch = Math.sin(Math.PI * u) * 0.12 // the rim domes a little in the middle
    const y = k % 2 ? -h * (0.8 + arch + rng.range(-0.04, 0.03)) : -h * (0.9 + arch + rng.range(-0.04, 0.06))
    pts.push([x + rng.range(-0.04, 0.04) * w, y])
  }
  pts.push([-hw * 0.95, -h * 0.58], [-hw * 0.45, -h * 0.2])
  return pts
}

/* ---------- moving finished paths ---------- */

const NUM = /-?\d+(?:\.\d+)?/g
/** Move every coordinate pair of a smoothed (M/C/Z, absolute) path. */
export function mapD(d: string, fn: (p: Pt) => Pt): string {
  const n = (d.match(NUM) ?? []).map(Number), out: string[] = []
  for (let i = 0; i + 1 < n.length; i += 2) {
    const [x, y] = fn([n[i], n[i + 1]])
    out.push(f(x), f(y))
  }
  let k = 0
  return d.replace(NUM, () => out[k++])
}
/** As SVG `rotate(deg) translate(tx ty)`. */
export const rotP = (deg: number, tx = 0, ty = 0) => ([x, y]: Pt): Pt => {
  const c = Math.cos(deg * D), s = Math.sin(deg * D)
  return [(x + tx) * c - (y + ty) * s, (x + tx) * s + (y + ty) * c]
}
/** As SVG `translate(tx ty) rotate(deg)`. */
export const placeP = (tx: number, ty: number, deg: number) => (p: Pt): Pt => {
  const [x, y] = rotP(deg)(p)
  return [x + tx, y + ty]
}
