import type { Rng } from '../../src/rng'
import type { Drawn } from './flowers'
import { dot, f, G, line, P, type Tone } from './paint'
import { at, blob, curve, petal, type Pt } from './shapes'

// Ported from painted-v13.html (:500-:560). Colour is a tone token (the palette colour set on the
// element as --bq-c), never a hex. The heads attach at (0,0) with no stem; the planter draws stems.

const D = Math.PI / 180

/** A tuft of tiny florets. White ones are cream over a shade shadow; tinted ones are `v` over `l`. */
function floret(rng: Rng, x: number, y: number, n: number, spread: number, rMin: number, rMax: number, tint: boolean): string {
  let s = ''
  for (let k = 0; k < n; k++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0, spread), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.8, rr = rng.range(rMin, rMax)
    s += dot(px + rr * 0.35, py + rr * 0.45, rr * 1.05, tint ? 'l' : 'shade', 0.75) + dot(px, py, rr, tint ? 'v' : 'cream', 1)
  }
  return s
}

function babysBreath(rng: Rng): string {
  let lines = '', blooms = ''
  const tint = rng.chance(0.3)
  const branch = (x: number, y: number, a: number, L: number, depth: number) => {
    const ex = x + Math.cos(a * D) * L, ey = y + Math.sin(a * D) * L
    lines += line(`M${f(x)} ${f(y)}Q${f((x + ex) / 2 + rng.range(-3, 3))} ${f((y + ey) / 2)} ${f(ex)} ${f(ey)}`, depth ? 0.45 : 0.7, 'wire')
    if (depth >= 2 || L < 6) { blooms += floret(rng, ex, ey, 4 + Math.floor(rng.r() * 4), 4.2, 1.8, 3, tint); return }
    if (depth === 1 && rng.chance(0.6)) blooms += floret(rng, ex, ey, 2 + Math.floor(rng.r() * 3), 3, 1.6, 2.6, tint)
    const kids = 2 + (rng.chance(0.4) ? 1 : 0)
    for (let k = 0; k < kids; k++) branch(ex, ey, a + rng.range(-42, 42), L * rng.range(0.5, 0.7), depth + 1)
  }
  // trunk length 0: three branches fan from the attach point
  for (let i = 0; i < 3; i++) branch(0, 0, -90 + rng.range(-24, 24), 70 * rng.range(0.32, 0.45), 0)
  return lines + blooms
}

function queenAnnes(rng: Rng): string {
  const tint = rng.chance(0.3)
  const W = rng.range(14, 19), k = 11
  // the umbel is about 2W across: spokes reach a little short of W so their florets stay inside it
  let s = P(blob(rng, W * 0.95, W * 0.36, 0.1), 'cream', 0.7, `translate(0 ${f(-W * 0.5)})`)
  for (let i = 0; i < k; i++) {
    const u = (i / (k - 1)) * 2 - 1, reach = (W - 4.6) * rng.range(0.9, 1.02)
    const ex = u * reach, ey = -W * (0.25 + 0.55 * Math.cos((u * Math.PI) / 2)) + rng.range(-2, 2)
    s += line(`M0 0L${f(ex)} ${f(ey)}`, 0.45, 'wire', 0.8)
    s += floret(rng, ex, ey - 1.5, 6 + Math.floor(rng.r() * 4), 4.5, 1.3, 2.2, tint)
  }
  return s + dot(0, -W * 0.78, 1.4, 'ink', 0.9)
}

/** Dark sepals hanging below a bud. */
function sepals(rng: Rng, n: number, len: number, spread: number): string {
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = 180 + (n === 1 ? 0 : -spread + (2 * spread * i) / (n - 1)) + rng.range(-8, 8)
    s += P(petal(rng, len * rng.range(0.8, 1.1), len * 0.22, { tip: 'point', belly: 1.3, bend: rng.range(-0.2, 0.2) }), 'dark', 0.85, `rotate(${f(a)})`)
  }
  return s
}

function larkspur(rng: Rng, len: number): string {
  const c = curve(len, rng.range(-0.2, 0.2) * len)
  let s = line(c.d, 1, 'stem')
  const n = 12
  for (let i = 0; i < n; i++) {
    const t = 0.32 + (i / n) * 0.68, p = c.pt(t), a = c.ang(t), side = i % 2 ? 1 : -1, sz = 11 * (1 - 0.6 * (i / n))
    const o: Pt = [p[0] + Math.cos((a + side * 90) * D) * sz * 0.45, p[1] + Math.sin((a + side * 90) * D) * sz * 0.45]
    if (i > n - 4) { s += P(blob(rng, sz * 0.5, sz * 0.8, 0.1, 7), 'l', 0.9, `translate(${f(o[0])} ${f(o[1])}) rotate(${f(a + 90)})`); continue }
    let fl = ''
    for (const r of [-60, 0, 60]) fl += P(petal(rng, sz, sz * 0.48, { belly: 0.8, wobble: 0.15 }), rng.chance(0.4) ? 'l' : 'b', 0.88, `rotate(${f(r + rng.range(-12, 12))})`)
    fl += dot(0, 0, sz * 0.2, 'd', 0.8)
    s += G(`translate(${f(o[0])} ${f(o[1])}) rotate(${f(a + 90 + side * 25)})`, fl)
  }
  return s
}

function buds(rng: Rng, len: number): string {
  const c = curve(len, rng.range(-0.3, 0.3) * len)
  let s = line(c.d, 0.8, 'stem')
  const bud = (p: Pt, a: number, k: number) =>
    at(p, a, sepals(rng, 2, 6 * k, 35) + P(petal(rng, 12 * k, 4.2 * k, { tip: 'point', belly: 1.4 }), 'b' as Tone, 0.9) + P(petal(rng, 8 * k, 1.8 * k, { tip: 'point' }), 'd', 0.5, 'translate(1.2 -1)'))
  for (let i = 0; i < 3; i++) {
    const t = 0.45 + i * 0.2, p = c.pt(t), a = c.ang(t) + (i % 2 ? 35 : -35), L = rng.range(8, 14)
    const e: Pt = [p[0] + Math.cos(a * D) * L, p[1] + Math.sin(a * D) * L]
    s += line(`M${f(p[0])} ${f(p[1])}L${f(e[0])} ${f(e[1])}`, 0.6, 'stem') + bud(e, a, rng.range(0.7, 0.9))
  }
  return s + bud(c.end, c.ang(1), 1)
}

export const queenAnnesHead = (rng: Rng): Drawn => ({ svg: queenAnnes(rng) })
export const babysBreathHead = (rng: Rng): Drawn => ({ svg: babysBreath(rng) })
export const larkspurDraw = (rng: Rng, len: number): Drawn => ({ svg: larkspur(rng, len) })
export const budsDraw = (rng: Rng, len: number): Drawn => ({ svg: buds(rng, len) })

export const FILLER_DRAWERS = {
  larkspur: larkspurDraw, buds: budsDraw, queenAnnesHead, babysBreathHead,
}
