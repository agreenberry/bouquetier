import type { Rng } from '../../src/rng'
import type { GreenKind } from '../../src/types'
import type { Drawn } from './flowers'
import { f, line, P, type Fixed } from './paint'
import { at, blob, curve, leaf, mapD, petal, placeP, type Pt } from './shapes'

// Ported from painted-v13.html (:425-:490). Each plant grows up from (0,0) on its own stem.
// The sketch's `out` argument is fixed at 1: fern, eucalyptus, olive and sprig always curl toward +x
// (the planter mirrors them). Grass and tendril keep their own shapes.

const D = Math.PI / 180

/** A stem that bends toward +x by up to `b` of its length. */
const stem = (rng: Rng, len: number, b: number) => curve(len, rng.range(0.05, b) * len, rng.range(-0.1, 0.1) * len)

/** Merged paths of several tones, in the given order. */
const paint = (by: Map<Fixed, string[]>, order: Fixed[], op = 0.9) =>
  order.map((t) => (by.get(t)?.length ? P(by.get(t)!.join(''), t, op) : '')).join('')
const push = (by: Map<Fixed, string[]>, t: Fixed, d: string) => by.set(t, [...(by.get(t) ?? []), d])

/**
 * A frond: many slim, pointed pinnae in opposite pairs, nearly square to the midrib, longest a
 * third of the way up and tapering to a pointed tip; each leans a little toward the tip.
 */
function fern(rng: Rng, len: number): string {
  const c = stem(rng, len, 0.25)
  const by = new Map<Fixed, string[]>()
  const n = Math.round(len / 4.2), maxL = Math.min(17, 7 + len * 0.09)
  for (let i = 0; i < n; i++) {
    const t = 0.05 + (i / n) * 0.92, p = c.pt(t), a = c.ang(t)
    const env = t < 0.3 ? 0.55 + 1.5 * t : 1 - ((t - 0.3) / 0.7) * 0.85
    const tone: Fixed = i % 3 === 2 ? 'olive' : i % 2 ? 'sage' : 'leaf'
    for (const side of [-1, 1]) {
      const L = maxL * env * rng.range(0.92, 1.06)
      const d = petal(rng, L, Math.max(1.1, L * 0.16), { tip: 'point', belly: 1, bend: -side * 0.15, wobble: 0.04 })
      push(by, tone, mapD(d, placeP(p[0], p[1], a + side * rng.range(60, 70) + 90)))
    }
  }
  push(by, 'leaf', mapD(petal(rng, maxL * 0.3, 1.4, { tip: 'point' }), placeP(c.end[0], c.end[1], c.ang(1) + 90)))
  return line(c.d, 0.6, 'vein') + paint(by, ['olive', 'leaf', 'sage'])
}

function eucalyptus(rng: Rng, len: number): string {
  const c = stem(rng, len, 0.35)
  let s = line(c.d, 0.7, 'euc')
  const n = Math.round(len / 9)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.7) / (n + 0.3), p = c.pt(t), a = c.ang(t), side = i % 2 ? 1 : -1, r = 11 * (1 - 0.45 * t) * rng.range(0.88, 1.12)
    const o: Pt = [p[0] + Math.cos((a + side * 90) * D) * r * 0.7, p[1] + Math.sin((a + side * 90) * D) * r * 0.7]
    s += P(blob(rng, r, r * 0.88, 0.08, 8), rng.chance(0.5) ? 'euc' : 'eucl', 0.9, `translate(${f(o[0])} ${f(o[1])})`)
    s += P(blob(rng, r * 0.45, r * 0.35, 0.15, 7), 'dew', 0.45, `translate(${f(o[0] - r * 0.2)} ${f(o[1] - r * 0.25)})`)
  }
  return s
}

function olive(rng: Rng, len: number): string {
  const c = stem(rng, len, 0.3)
  let s = line(c.d, 0.55, 'olived')
  const n = Math.round(len / 7)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = c.pt(t), a = c.ang(t), side = i % 2 ? 1 : -1
    s += at(p, a + side * rng.range(22, 36), leaf(rng, rng.range(22, 30) * (1 - 0.35 * t), rng.chance(0.5) ? 'olive' : 'olived', 0.16))
  }
  return s + at(c.end, c.ang(1) - 12, leaf(rng, 16, 'olive', 0.16)) + at(c.end, c.ang(1) + 14, leaf(rng, 13, 'olived', 0.16))
}

/**
 * A delicate sprig: a slender stem with small oval leaves in opposite pairs, getting smaller toward
 * the tip, which ends in a tiny closed pair.
 */
function sprig(rng: Rng, len: number): string {
  const c = stem(rng, len, 0.3)
  const by = new Map<Fixed, string[]>()
  const n = Math.max(3, Math.round(len / 13))
  for (let i = 0; i < n; i++) {
    const t = 0.16 + (i / (n - 1)) * 0.74, p = c.pt(t), a = c.ang(t), size = (17 - 8 * t) * rng.range(0.9, 1.1)
    for (const side of [-1, 1]) {
      // a short leaf-stalk keeps the pair apart where they meet the stem
      const d = petal(rng, size, size * 0.27, { belly: 0.95, tip: 'point', bend: -side * 0.04, wobble: 0.02 })
      const ang = a + side * rng.range(40, 52), q: Pt = [p[0] + Math.cos(ang * D) * 1.6, p[1] + Math.sin(ang * D) * 1.6]
      push(by, i % 2 ? 'sage' : 'leaf', mapD(d, placeP(q[0], q[1], ang + 90)))
    }
  }
  for (const side of [-1, 1]) push(by, 'leaf', mapD(petal(rng, 7, 2.4, { tip: 'point', bend: side * 0.1 }), placeP(c.end[0], c.end[1], c.ang(1) + side * 16 + 90)))
  return line(c.d, 0.8, 'stem') + paint(by, ['leaf', 'sage'])
}

function grass(rng: Rng, len: number): string {
  let s = ''
  const tones: Fixed[] = ['leaf', 'sage', 'olive']
  for (let i = 0; i < 4; i++) {
    s += P(petal(rng, len * rng.range(0.55, 1), 1.8, { tip: 'point', belly: 1, bend: rng.range(-0.35, 0.35), wobble: 0.05 }), rng.pick(tones), 0.85, `rotate(${f(rng.range(-16, 16))})`)
  }
  // an oat-like seed head nodding off one blade
  const c = curve(len * 1.05, rng.range(0.15, 0.35) * len * (rng.chance(0.5) ? 1 : -1))
  s += line(c.d, 0.6, 'wire')
  for (let i = 0; i < 7; i++) {
    const t = 0.62 + i * 0.055, p = c.pt(t)
    // the sketch's pale straw (#d8c597): gold, thinned
    s += P(blob(rng, 1.6, 3.4, 0.1, 6), 'gold', 0.6, `translate(${f(p[0] + (i % 2 ? 3 : -3))} ${f(p[1] + 2)}) rotate(${i % 2 ? 30 : -30})`)
  }
  return s
}

function tendril(rng: Rng, len: number): string {
  // a wiry line that wanders and ends in a curl
  const pts: Pt[] = [], n = 14, side = rng.chance(0.5) ? 1 : -1
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push([Math.sin(t * Math.PI * rng.range(1.2, 1.8)) * len * 0.12 * side, -len * t * 0.85])
  }
  const [ex, ey] = pts[n]
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 1.7, r = 7 * (1 - i / 11)
    pts.push([ex + side * (7 - Math.cos(a) * r - (7 - r)), ey - Math.sin(a) * r])
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`
  }
  let s = line(d, 0.7, 'stem')
  for (let i = 0; i < 3; i++) s += at(pts[3 + i * 3], -90 + (i % 2 ? 50 : -50), leaf(rng, rng.range(7, 11), 'leaf', 0.3))
  return s
}

const wrap = (fn: (rng: Rng, len: number) => string) => (rng: Rng, len: number): Drawn => ({ svg: fn(rng, len) })

export const GREEN_DRAWERS: Record<GreenKind, (rng: Rng, len: number) => Drawn> = {
  fern: wrap(fern), eucalyptus: wrap(eucalyptus), olive: wrap(olive),
  sprig: wrap(sprig), grass: wrap(grass), tendril: wrap(tendril),
}

