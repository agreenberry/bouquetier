import type { Piece } from '../types.js'

const D = Math.PI / 180
const f = (n: number) => String(+n.toFixed(1))

type Pt = [number, number]

/**
 * A stem is one cubic from the base to the tip (base + u·len, u along `dir`).
 * C1 bows sideways by `bend` (perp = u turned +90°); C2 sits on the stem's axis,
 * so the stem always arrives at the head along `dir` and `rot = dir + 90` is true.
 */
export function stemCurve(p: Piece): { c1: Pt; c2: Pt; end: Pt } {
  const ux = Math.cos(p.dir * D), uy = Math.sin(p.dir * D)
  const b = p.bend ?? 0, k = p.len * .33
  const end: Pt = [p.x + ux * p.len, p.y + uy * p.len]
  return { c1: [p.x + ux * k - uy * b, p.y + uy * k + ux * b], c2: [end[0] - ux * k, end[1] - uy * k], end }
}

/** Point and tangent angle (degrees) at t ∈ [0, 1] along the stem. */
export function stemAt(p: Piece, t: number): { x: number; y: number; angle: number } {
  const { c1, c2, end } = stemCurve(p)
  const s = 1 - t
  const w0 = s * s * s, w1 = 3 * s * s * t, w2 = 3 * s * t * t, w3 = t * t * t
  const x = w0 * p.x + w1 * c1[0] + w2 * c2[0] + w3 * end[0]
  const y = w0 * p.y + w1 * c1[1] + w2 * c2[1] + w3 * end[1]
  const dx = 3 * s * s * (c1[0] - p.x) + 6 * s * t * (c2[0] - c1[0]) + 3 * t * t * (end[0] - c2[0])
  const dy = 3 * s * s * (c1[1] - p.y) + 6 * s * t * (c2[1] - c1[1]) + 3 * t * t * (end[1] - c2[1])
  return { x, y, angle: dx === 0 && dy === 0 ? p.dir : Math.atan2(dy, dx) / D }
}

/** The stem as path data, `M from C c1 c2 tip`: the whole stem, or (t0 > 0) the part of it from t0 on. */
export function stemPath(p: Piece, t0 = 0): string {
  const { c1, c2, end } = stemCurve(p)
  let a: Pt = [p.x, p.y], b = c1, c = c2
  if (t0 > 0) {
    // de Casteljau: the right-hand part of the cubic split at t0
    const L = (u: Pt, v: Pt): Pt => [u[0] + (v[0] - u[0]) * t0, u[1] + (v[1] - u[1]) * t0]
    const ab = L(a, b), bc = L(b, c), cd = L(c, end), abc = L(ab, bc), bcd = L(bc, cd)
    a = L(abc, bcd); b = bcd; c = cd
  }
  return `M${f(a[0])} ${f(a[1])}C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(end[0])} ${f(end[1])}`
}
