import type { Rng } from '../../src/rng'
import type { Drawn } from './flowers'
import { dot, f, line, P, type Tone } from './paint'
import { at, blob, curve, mapD, petal, placeP, type Pt } from './shapes'

// Ported from painted-v13.html (:500-:560). Colour is a tone token (the palette colour set on the
// element as --bq-c), never a hex. The heads attach at (0,0) with no stem; the planter draws stems.

const D = Math.PI / 180
const circleD = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x - r)} ${f(y)}Z`

/** One tiny round flower: cream over a shade shadow, or (tinted) `v` over `l`. */
const floret = (x: number, y: number, r: number, tint: boolean): string =>
  dot(x + r * 0.3, y + r * 0.4, r, tint ? 'l' : 'shade', 0.8) + dot(x, y, r, tint ? 'v' : 'cream', 1)

/**
 * Gypsophila: a loose cloud of hair-fine stems that fork in pairs again and again, each tip
 * carrying one tiny white flower, with plenty of air between them.
 */
function babysBreath(rng: Rng): string {
  const wires = ['', '', '']           // thick to thin
  let blooms = ''
  const tint = rng.chance(0.3)
  const branch = (x: number, y: number, a: number, L: number, depth: number) => {
    const ex = x + Math.cos(a * D) * L, ey = y + Math.sin(a * D) * L
    wires[Math.min(depth, 2)] += `M${f(x)} ${f(y)}Q${f((x + ex) / 2 + rng.range(-1.5, 1.5))} ${f((y + ey) / 2)} ${f(ex)} ${f(ey)}`
    if (depth >= 4 || L < 3.5) {
      blooms += floret(ex, ey, rng.range(1.2, 1.75), tint)
      if (rng.chance(0.45)) blooms += floret(ex + rng.range(-2.2, 2.2), ey + rng.range(0.6, 2.4), rng.range(0.75, 1.05), tint)  // a bud
      return
    }
    if (depth >= 2 && rng.chance(0.2)) blooms += floret(ex, ey, rng.range(0.8, 1.1), tint)
    const spread = rng.range(13, 26), lean = rng.range(-6, 6)
    // each fork is pulled a little back towards upright, so the spray stays a rounded cloud
    for (const side of [-1, 1]) branch(ex, ey, -90 + (a + 90) * 0.72 + lean + side * spread * rng.range(0.8, 1.15), L * rng.range(0.62, 0.78), depth + 1)
  }
  // trunk length 0: three stems fan from the attach point
  for (let i = 0; i < 3; i++) branch(0, 0, -90 + (i - 1) * 14 + rng.range(-6, 6), 70 * rng.range(0.28, 0.34), 0)
  return line(wires[0], 0.6, 'wire') + line(wires[1], 0.42, 'wire') + line(wires[2], 0.3, 'wire', 0.85) + blooms
}

/**
 * A compound umbel seen from a little above the side: hair-fine rays fan from one point up to a
 * flat, gently domed top, and each ends in its own small umbellet of pinpoint florets, with air
 * between umbellets so the head reads as lace and not as one white mass.
 */
function queenAnnes(rng: Rng): string {
  const tint = rng.chance(0.3)
  const R = rng.range(14.5, 18), H = R * rng.range(0.55, 0.68), tilt = 0.22, n = 15
  // umbellet centres on a disc (sunflower spiral, jittered), tipped towards the viewer
  const cells: { x: number; y: number; z: number; r: number }[] = []
  for (let i = 0; i < n; i++) {
    const rr = R * Math.sqrt((i + 0.6) / n) * rng.range(0.92, 1.03), th = i * 2.39996 + rng.range(-0.25, 0.25)
    const z = Math.sin(th)                               // -1 back, 1 front
    const dome = (1 - (rr / R) ** 2) * R * 0.12
    cells.push({ x: Math.cos(th) * rr, y: -H - dome + z * rr * tilt, z, r: rng.range(2.4, 3.2) * (0.85 + 0.15 * (rr / R)) })
  }
  cells.sort((a, b) => a.z - b.z)
  let rays = '', hairs = '', wash = '', cream = ''
  for (const c of cells) {
    // the ray stops just under its umbellet, bending a touch outward on the way up
    const bx = c.x * 0.55, by = c.y * 0.5
    rays += `M0 0Q${f(bx)} ${f(by)} ${f(c.x)} ${f(c.y + 0.6)}`
    // the umbellet is a tiny umbel of its own: pedicels up to a flat-topped little disc of florets
    const m = 6 + Math.floor(rng.r() * 3), top = c.y - c.r * 0.7
    // a soft grey cushion under each umbellet, so white florets still read on white paper
    wash += P(blob(rng, c.r * 1.1, c.r * 0.42, 0.15, 7), tint ? 'l' : 'shade', 0.4, `translate(${f(c.x)} ${f(top + 0.5)})`)
    for (let j = 0; j < m; j++) {
      const q = c.r * Math.sqrt((j + 0.5) / m), t = j * 2.39996 + rng.range(-0.3, 0.3)
      const px = c.x + Math.cos(t) * q, py = top + Math.sin(t) * q * tilt * 1.4 - (1 - (q / c.r) ** 2) * 0.5
      hairs += `M${f(c.x)} ${f(c.y)}L${f(px)} ${f(py)}`
      const fr = rng.range(0.55, 0.8)
      cream += dot(px, py, fr, tint ? 'v' : 'cream', 1)
    }
  }
  let s = line(rays, 0.4, 'wire', 0.75) + line(hairs, 0.25, 'wire', 0.6) + wash + cream
  // many heads carry one dark floret at the very centre of the top
  if (rng.chance(0.6)) s += dot(0, -H - R * 0.12 - 1, 0.9, 'ink', 0.85)
  return s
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
  // a tall, slender spike: open five-petalled florets on short stalks, alternating sides, each with
  // a pale eye and a spur swept back up the stem; closed buds tighten toward the tip
  const c = curve(len, rng.range(-0.15, 0.15) * len)
  const by: Record<string, string[]> = { m: [], b: [], l: [], v: [], d: [] }
  let stalks = ''
  const n = Math.max(4, Math.round(len / 12)), buds = 4, k = len < 60 ? 0.85 : 1
  for (let i = 0; i < n; i++) {
    const t = 0.34 + (i / (n + buds - 1)) * 0.6, p = c.pt(t), a = c.ang(t), side = i % 2 ? 1 : -1
    const sz = 6.5 * (1 - (0.3 * i) / n) * k * rng.range(0.92, 1.08)
    const na = (a + side * 70) * D, o: Pt = [p[0] + Math.cos(na) * sz * 1.1, p[1] + Math.sin(na) * sz * 1.1]
    stalks += `M${f(p[0])} ${f(p[1])}L${f(o[0])} ${f(o[1])}`
    // the spur first, behind the face: a slim tail swept up along the stem
    by.m.push(mapD(petal(rng, sz * 1.3, sz * 0.17, { bend: -side * 0.35, tip: 'point' }), placeP(o[0], o[1], a + 90 - side * 25)))
    const spin = rng.range(0, 72), tone = i % 2 ? 'b' : 'l'
    for (let j = 0; j < 5; j++) by[tone].push(mapD(petal(rng, sz, sz * 0.45, { belly: 0.8, wobble: 0.08 }), placeP(o[0], o[1], spin + j * 72)))
    by.v.push(circleD(o[0], o[1], sz * 0.28))
    by.d.push(circleD(o[0], o[1], sz * 0.1))
  }
  for (let j = 0; j < buds; j++) {
    const t = 0.34 + ((n + j) / (n + buds - 1)) * 0.64, p = c.pt(Math.min(1, t)), a = c.ang(Math.min(1, t)), side = j % 2 ? 1 : -1
    const r = 3.6 * (1 - 0.15 * j) * k
    by[j < 2 ? 'b' : 'l'].push(mapD(petal(rng, r * 2.2, r * 0.8, { belly: 0.7 }), placeP(p[0], p[1], a + 90 + side * 30)))
  }
  return line(c.d, 0.9, 'stem') + line(stalks, 0.5, 'stem') +
    (['m', 'b', 'l', 'v', 'd'] as Tone[]).map((t) => (by[t].length ? P(by[t].join(''), t, t === 'd' ? 0.7 : 0.92) : '')).join('')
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
