import type { Rng } from '../../src/rng'
import type { BloomKind, View } from '../../src/types'
import { dot, f, G, P, PG, type Fixed, type Tone } from './paint'
import { blob, crescent, petal, ruffle, S, smooth, softStar, spoon, type Pt } from './shapes'

/** Art drawn with its attach point at (0,0); the head grows toward −y. */
export type Drawn = { svg: string }

// Ported from painted-v13.html. Colours are tone tokens (l b m d v) or fixed tokens.
// A `mix(a, b, t)` in the sketch becomes the nearer token: a when t < .5, else b.
// Where a translucent wash was mixed toward white (base → light by t), the base token keeps the
// sketch's lighter colour over paper with its opacity scaled by (1 − .45t); see `towardLight`.
// Yellow centres are fixed tokens (gold, amber) so they never follow the palette colour.

const D = Math.PI / 180
/** Opacity at which `b` over paper matches the sketch's mix(base, light, t) at opacity `op`. */
const towardLight = (t: number, op: number) => Math.round(op * (1 - 0.45 * t) * 100) / 100

/* ---------- merging: several same-colour patches as one path ---------- */

const NUM = /-?\d+(?:\.\d+)?/g
/** Move every coordinate pair of a smoothed (M/C/Z, absolute) path. */
function mapD(d: string, fn: (p: Pt) => Pt): string {
  const n = (d.match(NUM) ?? []).map(Number), out: string[] = []
  for (let i = 0; i + 1 < n.length; i += 2) {
    const [x, y] = fn([n[i], n[i + 1]])
    out.push(f(x), f(y))
  }
  let k = 0
  return d.replace(NUM, () => out[k++])
}
/** As SVG `rotate(deg) translate(tx ty)`. */
const rotP = (deg: number, tx = 0, ty = 0) => ([x, y]: Pt): Pt => {
  const c = Math.cos(deg * D), s = Math.sin(deg * D)
  return [(x + tx) * c - (y + ty) * s, (x + tx) * s + (y + ty) * c]
}
/** As SVG `translate(tx ty) rotate(deg)`. */
const placeP = (tx: number, ty: number, deg: number) => (p: Pt): Pt => {
  const [x, y] = rotP(deg)(p)
  return [x + tx, y + ty]
}
const circleD = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x - r)} ${f(y)}Z`
const ellipseD = (rx: number, ry: number) =>
  `M${f(-rx)} 0A${f(rx)} ${f(ry)} 0 1 0 ${f(rx)} 0A${f(rx)} ${f(ry)} 0 1 0 ${f(-rx)} 0Z`

/* ---------- shared pieces ---------- */

/** Sepals hanging below the base. Rounded tips (the sketch's were pointed). `merge` paints them as one path. */
function sepals(rng: Rng, n: number, len: number, spread: number, merge = false, colour: Fixed = 'dark'): string {
  const ds: string[] = []
  for (let i = 0; i < n; i++) {
    const a = 180 + (n === 1 ? 0 : -spread + (2 * spread * i) / (n - 1)) + rng.range(-8, 8)
    const d = petal(rng, len * rng.range(0.8, 1.1), len * 0.22, { tip: 'round', belly: 1.3, bend: rng.range(-0.2, 0.2) })
    ds.push(merge ? mapD(d, rotP(a)) : P(d, colour, 0.85, `rotate(${f(a)})`))
  }
  return merge ? P(ds.join(''), colour, 0.85) : ds.join('')
}

const squishFor = (rng: Rng, view: View) =>
  view === 'top' ? rng.range(0.84, 0.95) : view === 'three' ? rng.range(0.45, 0.55) : rng.range(0.2, 0.26)

/** Face-on machinery: petals around a centre, squashed to suggest the angle; a green cup below when tipped. */
function faceFlower(rng: Rng, view: View, R: number, squish: number, face: string): string {
  const under = view === 'top' ? '' : P(blob(rng, 7, 5, 0.1), 'dark', 0.8, `translate(0 ${f(R * squish * 0.35 + 3)})`) + sepals(rng, 3, 8, 50, true)
  const lift = view === 'top' ? R * 0.2 : R * squish + 4
  return G(`translate(0 ${f(-lift)}) rotate(${f(rng.range(-8, 8))})`, under + G(`scale(1 ${f(squish)})`, face))
}

/* ---------- tulip ---------- */

function tulip(rng: Rng, view: View): string {
  const sx = rng.range(0.92, 1.06), o = rng.range(0, 1) // o: how far the tips have opened
  let s = ''
  if (view !== 'side') {
    // tipped toward us: the back petals' flared tips, a soft glimpse inside, the front cup
    s += P(S(rng, [[-19, -28], [-21, -38], [-18 - 2 * o, -46], [-11, -45], [-4, -48], [3, -49], [10, -46], [18 + 2 * o, -45], [20, -37], [18, -27], [0, -24]], 0.6, sx), 'm', 0.95)
    s += P(ellipseD(14, 6), 'b', 0.95, 'translate(0 -37)')
    s += P(blob(rng, 7, 2.8, 0.1), 'd', 0.5, 'translate(0 -35)')
    s += P(S(rng, [[-19, -34], [-18, -22], [-13, -10], [-6, -3], [0, -1], [6, -3], [13, -10], [18, -22], [19, -34], [13, -31], [6, -33], [0, -30], [-6, -33], [-13, -31]], 0.5, sx), 'b', 0.96)
    s += P(S(rng, [[2, -3], [9, -8], [15, -18], [17, -30], [11, -31], [5, -24]], 1, sx), 'm', 0.35)
    return G(`rotate(${f(rng.range(-10, 10))}) scale(.8)`, s)
  }
  // side: an opening cup; the back petal peeks between flared tips
  s += P(S(rng, [[-8, -33], [-6, -43], [0, -48], [6, -43], [8, -33]], 0.5, sx), 'm', 0.9)
  s += P(S(rng, [[-1, -2], [-8, -6], [-14, -15], [-16, -27], [-17 - 3 * o, -37], [-20 - 4 * o, -44], [-16 - 3 * o, -47], [-10, -43], [-5, -34], [-2, -20]], 0.6, sx), 'b', towardLight(0.3, 0.96))
  s += P(S(rng, [[1, -2], [8, -6], [14, -14], [16, -26], [17 + 3 * o, -36], [19 + 4 * o, -43], [15 + 3 * o, -46], [9, -42], [5, -33], [2, -19]], 1, sx), 'm', 0.96)
  s += P(S(rng, [[0, -1], [-7, -5], [-11, -15], [-12, -28], [-10, -38], [-5, -44], [0, -46], [5, -44], [10, -38], [12, -27], [11, -14], [7, -5]], 1, sx), 'b', 0.97)
  return G(`rotate(${f(rng.range(-5, 5))}) scale(.8)`, s)
}

/* ---------- rose ---------- */

/** A rose's heart from above: separate petals spiralling in, each darker than the last. */
function roseSpiral(rng: Rng, n: number): string {
  let s = ''
  const spin = rng.range(0, 360)
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), a = spin + i * 137.5, r = 1.5 + i * 1.8, rx = 4 + i * 1.6
    const col: Tone = t < 0.2 ? 'd' : t < 0.45 ? 'm' : t < 0.75 ? 'b' : 'l'
    s += PG(crescent(rng, rx, rx * 0.58, rx * 0.2, 0.04), col, `rotate(${f(a)}) translate(0 ${f(-r)})`)
  }
  return s + P(blob(rng, 2.2, 2.2, 0.1, 6), 'd', 0.95)
}

function rose(rng: Rng, view: View): string {
  const sx = rng.range(0.92, 1.06)
  if (view === 'top') {
    let s = ''
    const r0 = rng.range(0, 72)
    for (let i = 0; i < 5; i++) s += PG(spoon(rng, rng.range(25, 28), 25), 'l', `rotate(${f(r0 + i * 72 + rng.range(-8, 8))})`)
    s += roseSpiral(rng, 10)
    return G(`translate(0 -22) scale(${f(sx * 0.95)} ${f(0.95 * rng.range(0.86, 0.95))})`, s)
  }
  let s = ''
  if (view === 'three') {
    // an open bowl tipped toward us: back petals, the spiral well, front petals with rolled lips
    s += PG(S(rng, [[-24, -28], [-26, -38], [-18, -48], [-6, -52], [2, -50], [0, -40], [-8, -32]], 0.6, sx), 'b')
    s += PG(S(rng, [[2, -32], [0, -44], [4, -51], [14, -50], [23, -43], [25, -33], [20, -26]], 0.6, sx), 'm')
    s += G(`translate(0 -38) scale(${f(0.95 * sx)} .5)`, roseSpiral(rng, 8))
    s += PG(S(rng, [[-25, -30], [-24, -18], [-17, -8], [-8, -3], [-2, -6], [-6, -16], [-8, -26], [-14, -31]], 0.6, sx), 'b')
    s += PG(S(rng, [[25, -31], [23, -18], [16, -8], [7, -3], [0, -4], [4, -16], [8, -26], [15, -31]], 0.6, sx), 'm')
    s += PG(S(rng, [[-16, -24], [-16, -13], [-9, -4], [0, -2], [9, -4], [15, -12], [15, -23], [8, -20], [0, -23], [-8, -20]], 0.6, sx), 'b')
    s += PG(S(rng, [[-27, -31], [-21, -35], [-14, -32], [-20, -30]], 0.3, sx), 'v')
    return G(`rotate(${f(rng.range(-8, 8))}) scale(.9)`, s)
  }
  // side: a tall bud wrapped in petals, the spiral just breaking open at the top
  s += PG(S(rng, [[-20, -22], [-23, -32], [-17, -40], [-9, -38], [-8, -28]], 0.5, sx), 'm')
  s += PG(S(rng, [[20, -22], [23, -32], [17, -41], [9, -39], [8, -28]], 0.5, sx), 'm')
  s += PG(S(rng, [[-11, -20], [-12, -34], [-8, -44], [0, -47], [8, -44], [12, -34], [11, -20]], 0.5, sx), 'm')
  s += PG(crescent(rng, 5, 3.6, 1.4, 0.05), 'd', 'translate(1 -45) rotate(180)')
  s += PG(S(rng, [[-12, -34], [-9, -43], [-1, -47], [4, -45], [-2, -42], [-7, -37], [-9, -29]], 0.4, sx), 'b')
  s += PG(S(rng, [[11, -36], [9, -42], [3, -45], [6, -40], [8, -33], [9, -27]], 0.4, sx), 'd')
  s += PG(S(rng, [[-22, -30], [-21, -18], [-15, -8], [-7, -3], [-2, -6], [-6, -16], [-8, -26], [-13, -33]], 0.5, sx), 'b')
  s += PG(S(rng, [[22, -31], [21, -18], [15, -8], [7, -3], [0, -4], [4, -16], [7, -26], [13, -33]], 0.5, sx), 'm')
  s += PG(S(rng, [[-15, -22], [-15, -12], [-8, -4], [0, -2], [8, -4], [14, -11], [14, -21], [7, -18], [0, -21], [-7, -18]], 0.5, sx), 'b')
  s += PG(S(rng, [[-24, -30], [-19, -35], [-12, -33], [-18, -30]], 0.3, sx), 'v')
  return G(`rotate(${f(rng.range(-5, 5))}) scale(.9)`, s)
}

/* ---------- peony ---------- */

/**
 * A peony is a ball of ruffled petals sitting in a low cup of broad guard petals. Every petal is
 * placed on a hemisphere in 3D, tipped toward the viewer by `tilt` (side ≈ 15°, three ≈ 40°,
 * top = 90°), then painted back to front. Same-tone petals in one depth band share a path (their
 * paper-gap outlines still separate them), so the head stays a dozen shapes however many petals.
 */
function peony(rng: Rng, view: View): string {
  const tilt = (view === 'top' ? 90 : view === 'three' ? rng.range(36, 44) : rng.range(10, 18)) * D
  const R = rng.range(19, 21), sx = rng.range(0.94, 1.06), spin = rng.range(0, 360)
  const ct = Math.cos(tilt), st = Math.sin(tilt)
  // 3D (x right, y up, z toward us) → screen; z' > 0 faces us
  // side and three-quarter balls stand a little taller than wide
  const E = view === 'top' ? 1 : 1.15
  const proj = ([x, y, z]: [number, number, number]) => ({ x: x * sx, y: -(y * E * ct - z * st), z: z * ct + y * E * st })
  let bottom = 0
  type Pet = { z: number; band: number; tone: Tone; d: string }
  const pets: Pet[] = []
  const put = (base: [number, number, number], dir: [number, number, number], w: number, h: number, lobes: number, band: number, tone: Tone) => {
    const b = proj(base), t = proj(dir)
    const len = Math.hypot(t.x, t.y), deg = len < 0.2 ? rng.range(0, 360) : Math.atan2(t.y, t.x) / D + 90
    const sl = 0.45 + 0.55 * Math.min(1, len), sw = 0.8 + 0.2 * Math.abs(t.z)
    const pts = ruffle(rng, w, h, lobes).map(([x, y]): Pt => [x * sw, y * sl])
    if (band === 0 || band === 3) bottom = Math.max(bottom, b.y)
    pets.push({ z: b.z, band, tone, d: mapD(smooth(pts), placeP(b.x, b.y, deg)) })
  }
  // guard petals: a cup of broad petals below the ball, flaring up and out
  const ng = 7
  for (let i = 0; i < ng; i++) {
    const th = (spin + (i * 360) / ng + rng.range(-12, 12)) * D, s = Math.sin(th), c = Math.cos(th)
    // from above the whole cup lies under the ball; from the side the near guards wrap its front
    const front = view !== 'top' && c > 0.2, k = front ? 0.78 : 1
    put([s * R * 0.5, -R * 0.5, c * R * 0.5], [s * 0.5, 0.87, c * 0.5], rng.range(23, 27) * k, rng.range(20, 24) * k, 2,
      front ? 3 : 0, front ? rng.pick<Tone>(['b', 'l']) : rng.chance(0.5) ? 'm' : 'b')
  }
  // the ball: rings of ruffled petals by latitude, smaller and paler toward the crown
  const rings: [lat: number, n: number, w: number, h: number][] = [[8, 9, 18, 15], [32, 8, 16, 13], [56, 6, 14, 11], [80, 4, 12, 10]]
  for (const [lat, n, w, h] of rings) {
    const off = rng.range(0, 360)
    for (let i = 0; i < n; i++) {
      const la = (lat + rng.range(-6, 6)) * D, th = (off + (i * 360) / n + rng.range(-10, 10)) * D
      const N: [number, number, number] = [Math.cos(la) * Math.sin(th), Math.sin(la), Math.cos(la) * Math.cos(th)]
      const z = proj(N).z
      if (z < (view === 'top' ? -0.25 : 0.05)) continue // hidden behind the ball or its front rows
      const crown = lat > 50
      const tone: Tone = crown ? rng.pick<Tone>(['v', 'l', 'v']) : z < 0.3 ? rng.pick<Tone>(['b', 'l']) : rng.pick<Tone>(['l', 'l', 'v'])
      const k = rng.range(0.9, 1.12)
      // the petal stands from inside the ball out through its surface
      put([N[0] * R * 0.55, N[1] * R * 0.55, N[2] * R * 0.55], N, w * k, h * k, 2, z < 0.35 ? 1 : 2, tone)
    }
  }
  pets.sort((p, q) => p.band - q.band || p.z - q.z)
  // merge by band and tone, keeping the bands' order; within a band, darker tones first
  const order: Tone[] = ['d', 'm', 'b', 'l', 'v']
  // shadow between the petals, kept up inside the ball so it never shows below the cup
  let s = P(blob(rng, R * 0.95 * sx, R * (0.5 + 0.4 * st), 0.08, 8), 'm', 0.9, `translate(0 ${f(-R * 0.15 * ct)})`)
  const creases: string[] = []
  for (let band = 0; band < 4; band++) {
    for (const tone of order) {
      const ds = pets.filter((p) => p.band === band && p.tone === tone).map((p) => p.d)
      if (ds.length) s += PG(ds.join(''), tone)
    }
    if (band === 1) s += P(blob(rng, R * 0.5 * sx, R * 0.3, 0.2, 7), 'b', 0.35, `translate(0 ${f(-R * 0.35 * st)})`)
  }
  for (let i = 0; i < 4; i++) {
    // deep folds on the face turned toward us, never on the silhouette
    const la = rng.range(view === 'top' ? 50 : 20, view === 'top' ? 80 : 55) * D, th = rng.range(-70, 70) * D
    const p = proj([Math.cos(la) * Math.sin(th), Math.sin(la), Math.cos(la) * Math.cos(th)])
    creases.push(mapD(crescent(rng, rng.range(3, 4.5), rng.range(1.6, 2.2), 0.7, 0.03), placeP(p.x * R, p.y * R, 180 + rng.range(-40, 40))))
  }
  s += P(creases.join(''), 'd', 0.45)
  if (view === 'top') return G(`translate(0 -24) rotate(${f(rng.range(0, 360))})`, s)
  // seat the cup's base on the attach point; a calyx shows under it
  return G(`translate(0 ${f(-bottom)}) rotate(${f(rng.range(-6, 6))})`, G(`translate(0 ${f(bottom - 2)})`, sepals(rng, 3, 7, 45, true)) + s)
}

/* ---------- sweet pea ---------- */

function sweetPea(rng: Rng, view: View): string {
  // a big ruffled heart of a petal standing up, two small wings in front, a pale keel
  const k = view === 'top' ? 1 : view === 'three' ? 0.62 : 0.82
  const turn = view === 'top' ? rng.range(-8, 8) : rng.range(-22, 22)
  let s = P(S(rng, [[-4, 2], [-5, -5], [0, -8], [5, -5], [4, 2]], 0.3), 'leaf', 0.9)
  s += sepals(rng, 3, 7, 40)
  const std: Pt[] = [[0, -5], [-10, -9], [-20, -17], [-23, -28], [-19, -38], [-10, -44], [-3, -41], [0, -38], [4, -42], [12, -44], [20, -37], [23, -26], [20, -15], [10, -8]]
  s += P(S(rng, std, 1, k), 'l', 0.95)
  s += P(S(rng, [[0, -7], [-7, -12], [-12, -22], [-10, -32], [-3, -36], [0, -32], [3, -36], [10, -32], [12, -22], [7, -12]], 0.8, k), 'l', 0.7)
  for (const a of [-50, -25, 0, 25, 50]) s += P(petal(rng, rng.range(22, 28), 1.1, { wobble: 0.2 }), 'b', 0.45, `translate(0 -7) scale(${f(k)} 1) rotate(${a})`)
  if (view !== 'top') {
    s += P(S(rng, [[-1, -6], [-9, -9], [-15, -16], [-14, -23], [-8, -22], [-3, -15]], 0.6, k), 'b', 0.95)
    s += P(S(rng, [[1, -6], [9, -9], [14, -15], [13, -22], [7, -21], [3, -14]], 0.6, k), 'm', 0.93)
    s += P(S(rng, [[-2, -6], [2, -6], [5, -1], [3, 2], [-1, -1]], 0.3, k), 'cream', 0.95)
  } else {
    s += P(S(rng, [[-1, -6], [-9, -3], [-15, -8], [-15, -16], [-9, -20], [-3, -15]], 0.4), 'b', 0.95)
    s += P(S(rng, [[1, -6], [9, -3], [15, -8], [15, -16], [9, -20], [3, -15]], 0.4), 'm', 0.93)
    s += P(S(rng, [[-3, -7], [0, -2], [3, -7], [0, -14]], 0.2), 'cream', 0.95)
  }
  return G(`rotate(${f(turn)})`, s)
}

/* ---------- face-on blooms ---------- */

function cosmos(rng: Rng, view: View): string {
  const R = rng.range(30, 36), n = 8, squish = squishFor(rng, view)
  let s = ''
  const marks: string[] = [], pollen: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n + rng.range(-7, 7), len = R * rng.range(0.88, 1.08)
    s += P(petal(rng, len, R * 0.27, { wedge: true, tip: 'teeth', wobble: 0.07, asym: rng.range(-0.1, 0.1) }), 'b', i % 3 ? 0.9 : towardLight(0.3, 0.9), `rotate(${f(a)})`)
    marks.push(mapD(petal(rng, len * 0.45, R * 0.16, { belly: 0.9, wobble: 0.2 }), rotP(a)))
  }
  s += P(marks.join(''), 'd', 0.38)
  s += dot(0, 0, R * 0.23, 'ink', 0.92)
  for (let i = 0; i < 13; i++) {
    const a = rng.range(0, Math.PI * 2), rr = R * rng.range(0.16, 0.3)
    pollen.push(circleD(Math.cos(a) * rr, Math.sin(a) * rr, rng.range(1, 2.2)))
  }
  s += P(pollen.join(''), 'gold', 0.9)
  return faceFlower(rng, view, R, squish, s)
}

function anemone(rng: Rng, view: View): string {
  const R = rng.range(28, 33), r0 = rng.range(0, 60), squish = squishFor(rng, view)
  let s = ''
  for (let i = 0; i < 6; i++) {
    const a = r0 + i * 60 + rng.range(-8, 8), len = R * rng.range(0.9, 1.05)
    s += G(`rotate(${f(a)})`, P(petal(rng, len, R * 0.52, { belly: 0.7, wobble: 0.07 }), 'b', i % 2 ? 0.9 : towardLight(0.35, 0.9)) + P(petal(rng, len * 0.7, R * 0.12, { wobble: 0.2 }), 'v', 0.45, `translate(${f(rng.range(-3, 3))} 0)`))
  }
  s += dot(0, 0, R * 0.28, 'ink', 0.92)
  const stamens: string[] = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng.r() * 0.2, rr = R * rng.range(0.3, 0.38)
    stamens.push(circleD(Math.cos(a) * rr, Math.sin(a) * rr, rng.range(1, 1.7)))
  }
  s += P(stamens.join(''), 'ink', 0.75)
  return faceFlower(rng, view, R, squish, s)
}

function daisy(rng: Rng, view: View): string {
  // white rays with just a breath of the palette colour, and a sunny dome
  const R = rng.range(24, 29), n = 15, squish = squishFor(rng, view)
  // rays in three interleaved paths: rays in one path are 72° apart, so none of them overlap
  const back: string[][] = [[], [], []], front: string[][] = [[], [], []]
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n + rng.range(-6, 6), len = R * rng.range(0.82, 1.04), d = petal(rng, len, R * 0.17, { belly: 0.9, wobble: 0.08 })
    back[i % 3].push(mapD(d, rotP(a + 5, 1, 1)))
    front[i % 3].push(mapD(d, rotP(a)))
  }
  let s = back.map((g) => P(g.join(''), 'shade', 0.75)).join('') + front.map((g) => P(g.join(''), 'cream', 0.97)).join('')
  s += P(blob(rng, R * 0.27, R * 0.27, 0.08), 'gold', 0.95)
  s += P(blob(rng, R * 0.16, R * 0.14, 0.15), 'amber', 0.6, `translate(${f(R * 0.06)} ${f(R * 0.06)})`)
  return faceFlower(rng, view, R, squish, s)
}

/* ---------- spikes ---------- */

function hyacinth(rng: Rng): string {
  // a dense spire of little starry bells, broad at the bottom, narrowing to buds
  const H = rng.range(58, 70), W = rng.range(13, 16)
  type Floret = { x: number; y: number; r: number; z: number; t: number; back: boolean }
  const florets: Floret[] = []
  const rows = 8 // sketch: 11 rows of 4 (40 florets); 8 rows of 3, slightly larger (22 florets)
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = -6 - t * H, w = W * (1 - 0.5 * Math.pow(t, 1.4)), per = t > 0.85 ? 2 : 3
    for (let j = 0; j < per; j++) {
      const u = (j / (per - 1)) * 2 - 1, depth = 1 - Math.abs(u)
      florets.push({ x: u * w + rng.range(-2, 2), y: y + rng.range(-2, 2), r: (6.2 - 2.6 * t) * 1.3 * rng.range(0.9, 1.1), z: depth + rng.r() * 0.4, t, back: rng.chance(0.35) })
    }
  }
  florets.sort((a, b) => a.z - b.z)
  let s = P(blob(rng, W * 1.05, H * 0.5, 0.1), 'm', 0.55, `translate(0 ${f(-6 - H * 0.45)})`)
  for (const fl of florets) {
    const col: Tone = fl.t > 0.85 ? 'l' : fl.back ? 'm' : rng.pick<Tone>(['b', 'l', 'b'])
    s += P(softStar(rng, fl.r, 6, 0.7), col, 0.92, `translate(${f(fl.x)} ${f(fl.y)}) rotate(${f(rng.range(0, 60))}) scale(1 ${f(rng.range(0.75, 1))})`)
  }
  // each open bell's dark eye, as one path; eyes a later floret paints over are left out
  const eyes = florets
    .filter((fl, i) => fl.t <= 0.85 && !florets.slice(i + 1).some((o) => Math.hypot(o.x - fl.x, o.y - fl.y) < o.r * 0.7))
    .map((fl) => circleD(fl.x, fl.y, fl.r * 0.22))
  return s + (eyes.length ? P(eyes.join(''), 'd', 0.7) : '')
}

function snapdragon(rng: Rng): string {
  // puffy two-lipped florets climbing a stem, tapering to green-tipped buds
  const H = rng.range(60, 72), lean = rng.range(-0.12, 0.12)
  let s = ''
  const n = 10
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = -4 - t * H, x = lean * t * H + (i % 2 ? 4 : -4) * (1 - t), r = 8 * (1 - 0.55 * t)
    if (t > 0.7) {
      const green = 0.25 + (0.4 * (t - 0.7)) / 0.3
      s += P(blob(rng, r * 0.55, r * 0.8, 0.1, 7), green < 0.5 ? 'l' : 'sage', 0.9, `translate(${f(x)} ${f(y)})`)
      continue
    }
    const side = i % 2 ? 1 : -1
    s += G(`translate(${f(x)} ${f(y)}) rotate(${f(side * rng.range(10, 30))})`,
      P(blob(rng, r, r * 0.8, 0.12, 8), rng.chance(0.5) ? 'b' : 'm', 0.92) +
      P(blob(rng, r * 0.7, r * 0.45, 0.15, 7), 'l', 0.9, `translate(${f(side * r * 0.25)} ${f(r * 0.45)})`) +
      P(blob(rng, r * 0.3, r * 0.2, 0.2, 6), 'gold', 0.8, `translate(${f(side * r * 0.2)} ${f(r * 0.2)})`))
  }
  return s
}

/* ---------- registry ---------- */

type Drawer = { views: View[]; draw(rng: Rng, view: View): Drawn }
const faces = (fn: (rng: Rng, view: View) => string): Drawer => ({ views: ['side', 'three', 'top'], draw: (rng, view) => ({ svg: fn(rng, view) }) })

export const FLOWER_DRAWERS: Record<BloomKind, Drawer> = {
  tulip: { views: ['side', 'three'], draw: (rng, view) => ({ svg: tulip(rng, view) }) },
  rose: faces(rose),
  peony: faces(peony),
  cosmos: faces(cosmos),
  anemone: faces(anemone),
  daisy: faces(daisy),
  'sweet pea': faces(sweetPea),
  hyacinth: { views: ['one'], draw: (rng) => ({ svg: hyacinth(rng) }) },
  snapdragon: { views: ['one'], draw: (rng) => ({ svg: snapdragon(rng) }) },
}
