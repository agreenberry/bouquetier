import type { Rng } from '../../src/rng'
import type { BloomKind, View } from '../../src/types'
import { f, G, line, P, PG, type Fixed, type Tone } from './paint'
import { blob, crescent, mapD, petal, placeP, rotP, ruffle, S, smooth, softStar, spoon, type Pt } from './shapes'
import { camera, disc, frame, lay, Layers, tiltFor, type Cam, type V3 } from './space'

/** Art drawn with its attach point at (0,0); the head grows toward −y. */
export type Drawn = { svg: string }

const D = Math.PI / 180

/* ---------- merging: several same-colour patches as one path ---------- */

const circleD = (x: number, y: number, r: number) =>
  `M${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x - r)} ${f(y)}Z`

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

/* ---------- whorls in space ---------- */

type Whorl = {
  n: number; rise: number; base: number; off?: number; jit?: number
  shape: (i: number) => string
  tone: (i: number, front: boolean) => Tone | Fixed
  /** an unpainted-edge wash under each petal (a shadow), and a streak over it */
  under?: { tone: Fixed | Tone; shift: number }
  mark?: (i: number) => string
}

/**
 * Petals in whorls around the axis, laid in space. A petal leaning toward us (in any view but from
 * above) paints after the centre; the rest paint before it. Outer whorls go furthest back and
 * furthest forward, so whorls nest. Returns the head with its attach point at (0,0).
 */
function whorled(rng: Rng, view: View, cam: Cam, whorls: Whorl[], centre: string, o: { stemTop: number; calyx: boolean; markOp?: number; lift?: number }): string {
  const L = new Layers(), U = new Layers(), M = new Layers()
  whorls.forEach((w, k) => {
    const off = w.off ?? rng.range(0, 360)
    for (let i = 0; i < w.n; i++) {
      const th = off + (i * 360) / w.n + rng.range(-(w.jit ?? 6), w.jit ?? 6)
      const { dir, side } = frame(th, w.rise + rng.range(-3, 3))
      const toward = dir[2] * cam.ct
      const front = view !== 'top' && toward > 0.12
      const band = front ? 100 - k : k
      const origin: V3 = [Math.sin(th * D) * w.base, 0, Math.cos(th * D) * w.base]
      const d = w.shape(i)
      L.add(band, w.tone(i, front), lay(cam, d, origin, dir, side).d)
      if (w.under) {
        const u = frame(th + w.under.shift, w.rise - 2)
        U.add(band, w.under.tone, lay(cam, d, origin, u.dir, u.side).d)
      }
      if (w.mark) M.add(band, 'd', lay(cam, w.mark(i), origin, dir, side).d)
    }
  })
  const order: (Tone | Fixed)[] = ['shade', 'd', 'm', 'b', 'l', 'v', 'cream']
  const bands = [...new Set([...L.keys(), 50])].sort((a, b) => a - b)
  let head = ''
  for (const b of bands) {
    head += U.band(b, order, false, 0.75) + L.band(b, order, true) + M.band(b, order, false, o.markOp ?? 0.38)
    if (b === 50) head += centre
  }
  if (view === 'top') return G(`translate(0 ${f(-(o.lift ?? 0))}) rotate(${f(rng.range(-10, 10))})`, head)
  // attach where the stem meets the head, just under the receptacle; a green calyx hides the join
  const q = cam.proj([0, -o.stemTop, 0])
  const calyx = o.calyx ? P(blob(rng, 5, 4, 0.1), 'dark', 0.8, 'translate(0 -2)') + sepals(rng, 3, 7, 50, true) : ''
  return calyx + G(`rotate(${f(rng.range(-6, 6))}) translate(${f(-q.x)} ${f(-q.y)})`, head)
}

/* ---------- tulip ---------- */

/**
 * A plain goblet: one broad front tepal, a tepal either side, and (as it opens) the back tepals'
 * tips between them. Three stages: a closed bud, half open, and open with the side tepals flared.
 * The front tepal sits a little off centre, so the cup reads as turned. Tips are rounded, not
 * pointed. Shape first, no extra washes; a thin darker line round the edges keeps it readable.
 */
function tulip(rng: Rng, _view: View): string {
  const stage = rng.int(0, 2), sx = rng.range(0.92, 1.05), dx = rng.range(-3, 3)
  const j = (n: number) => f(n + rng.range(-0.5, 0.5))
  const C = (...n: number[]) => `C${j(n[0] * sx)} ${j(n[1])} ${j(n[2] * sx)} ${j(n[3])} ${f(n[4] * sx)} ${f(n[5])}`
  // per stage: side bulge, side tip, front height
  const [bw, tx, ty, fh] = ([[15.5, 9.5, -47, -50], [18, 13.5, -45, -48], [19.5, 19, -41, -45]] as const)[stage]
  // a side tepal: its outer edge up to a rounded tip, then a top edge sloping in behind the front tepal
  const outer = (s: number) => `M0 0` + C(10 * s, 0, bw * s, -8, bw * s, -21) + C(bw * s, -31, (tx + 2) * s, ty + 8, (tx + 1.5) * s, ty + 2.5) +
    C((tx + 1.5) * s, ty - 1.5, (tx - 2) * s, ty - 2, (tx - 4) * s, ty)
  const side = (s: number) => outer(s) + C((tx - 7) * s, ty + 2.5, 3 * s, ty + 4, 2 * s, ty + 9) + C(1 * s, -20, 1 * s, -8, 0, 0) + 'Z'
  const fx = (x: number) => x + dx // the front tepal, shifted for the turn
  const front = `M${f(dx * 0.3)} 1` + C(fx(-8), 1, fx(-11), -9, fx(-11), -21) + C(fx(-11), -33, fx(-5), fh + 0.5, fx(0), fh) +
    C(fx(5), fh + 0.5, fx(11), -33, fx(11), -21) + C(fx(11), -9, fx(8), 1, dx * 0.3, 1)
  let s = ''
  if (stage > 0) {
    // back tepals: two rounded tips in the notches either side of the front tip
    const h = stage === 2 ? -44 : -42.5, w = stage === 2 ? 8 : 6.5
    const o = w + 3.5, i = w - 3
    s += P(`M${f(-10 * sx)} -26` + C(-10, -36, -o, h + 5, -o, h + 1.5) + C(-o, h - 2.5, -i, h - 2.5, -i, h + 1.5) +
      C(-i + 1, h + 5, -3, -38.5, 0, -38) + C(3, -38.5, i - 1, h + 5, i, h + 1.5) + C(i, h - 2.5, o, h - 2.5, o, h + 1.5) +
      C(o, h + 5, 10, -36, 10, -26) + 'Z', 'd', 0.65)
  }
  s += PG(side(-1), 'l') + PG(side(1), 'm') + PG(front + 'Z', 'b')
  s += line(front + outer(-1) + outer(1), 0.6, 'd', 0.5)
  return G(`rotate(${f(rng.range(-7, 7))}) scale(.78)`, s) // a tulip head is smaller than a rose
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
  // side and three-quarter: a high-centred bud of wrapped petals, opening outward into a cup
  const cam = camera(tiltFor(rng, view) * 0.85, sx), R = rng.range(29, 32)
  const pet = (len: number, wid: number) => () => spoon(rng, len * rng.range(0.92, 1.06), wid, 0.4)
  const whorls: Whorl[] = [
    { n: 5, rise: rng.range(44, 52), base: R * 0.1, shape: pet(R * 0.85, R * 0.85), tone: (_, fr) => (fr ? 'b' : 'm') },
    { n: 5, rise: rng.range(66, 72), base: R * 0.07, shape: pet(R * 0.78, R * 0.75), tone: (_, fr) => (fr ? 'l' : 'b') },
    { n: 4, rise: 82, base: R * 0.04, shape: pet(R * 0.7, R * 0.62), tone: () => 'm' },
  ]
  // the spiral heart closes the top of the bud
  const top = cam.proj([0, R * 0.66, 0])
  const centre = G(`translate(${f(top.x)} ${f(top.y)}) scale(${f(0.62 * sx)} ${f(0.62 * Math.max(0.3, cam.st))})`, roseSpiralMerged(rng, 7))
  return whorled(rng, view, cam, whorls, centre, { stemTop: R * 0.08, calyx: true })
}

/** The spiral heart as one path per tone (outer, paler turns first). */
function roseSpiralMerged(rng: Rng, n: number): string {
  const by: Record<string, string[]> = { l: [], b: [], m: [], d: [] }
  const spin = rng.range(0, 360)
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), rx = 4 + i * 1.6
    const col = t < 0.2 ? 'd' : t < 0.45 ? 'm' : t < 0.75 ? 'b' : 'l'
    by[col].push(mapD(crescent(rng, rx, rx * 0.58, rx * 0.2, 0.04), rotP(spin + i * 137.5, 0, -(1.5 + i * 1.8))))
  }
  return (['l', 'b', 'm', 'd'] as Tone[]).map((t) => (by[t].length ? PG(by[t].join(''), t) : '')).join('') + P(blob(rng, 2.2, 2.2, 0.1, 6), 'd', 0.95)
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
  const R = rng.range(16.5, 18), sx = rng.range(0.94, 1.06), spin = rng.range(0, 360)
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
  if (view === 'top') return G(`translate(0 -22) rotate(${f(rng.range(0, 360))}) scale(.88)`, s)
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
  // the standard: a broad, crinkled heart, notched at the top, its rim rippling all the way round
  const std: Pt[] = [[0, -5], [-10, -9], [-18, -15], [-23, -24]]
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, a = Math.PI * (0.92 - 0.84 * u) // across the top, left to right
    const notch = Math.exp(-((u - 0.5) ** 2) / 0.006) * 7
    const r = 23 + (i % 2 ? -1.6 : 1.2) + rng.range(-0.6, 0.6)
    std.push([Math.cos(a) * r, -24 - Math.sin(a) * (r - 6) + notch])
  }
  std.push([23, -24], [18, -15], [10, -9])
  s += PG(S(rng, std, 0.4, k), 'l')
  s += P(S(rng, [[0, -7], [-7, -12], [-12, -22], [-10, -32], [-3, -35], [0, -31], [3, -35], [10, -32], [12, -22], [7, -12]], 0.8, k), 'b', 0.35)
  const veins: string[] = []
  for (const a of [-48, -24, 0, 24, 48]) veins.push(mapD(petal(rng, rng.range(20, 26), 0.9, { wobble: 0.2 }), ([x, y]) => { const [rx, ry] = rotP(a)([x, y]); return [rx * k, ry - 7] }))
  s += P(veins.join(''), 'b', 0.4)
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
  // eight broad rays with toothed tips, in a shallow saucer; a dark eye with gold pollen
  const R = rng.range(18, 21.5), cam = camera(tiltFor(rng, view), rng.range(0.94, 1.06))
  const whorls: Whorl[] = [{
    n: 8, rise: rng.range(8, 16), base: R * 0.12, jit: 7,
    shape: () => petal(rng, R * rng.range(0.86, 1.04), R * 0.27, { wedge: true, tip: 'teeth', wobble: 0.07, asym: rng.range(-0.1, 0.1) }),
    tone: (i) => (i % 3 ? 'b' : 'l'),
    mark: () => petal(rng, R * 0.42, R * 0.15, { belly: 0.9, wobble: 0.2 }),
  }]
  let centre = P(disc(cam, R * 0.22, R * 0.04, 9, rng, 0.06), 'ink', 0.92)
  const pollen: string[] = []
  for (let i = 0; i < 12; i++) {
    const a = rng.range(0, Math.PI * 2), rr = R * rng.range(0.08, 0.22), q = cam.proj([Math.cos(a) * rr, R * 0.07, Math.sin(a) * rr])
    pollen.push(circleD(q.x, q.y, rng.range(1, 2)))
  }
  centre += P(pollen.join(''), 'gold', 0.9)
  return whorled(rng, view, cam, whorls, centre, { stemTop: R * 0.1, calyx: true, lift: R * 0.2 })
}

function anemone(rng: Rng, view: View): string {
  // two overlapping whorls of broad, rounded petals in a cup; a black button ringed with stamens
  const R = rng.range(21, 24.5), cam = camera(tiltFor(rng, view), rng.range(0.94, 1.06)), off = rng.range(0, 360)
  const broad = (k: number) => () => petal(rng, R * k * rng.range(0.92, 1.04), R * 0.5, { belly: 0.7, wobble: 0.06 })
  const streak = () => petal(rng, R * 0.6, R * 0.1, { wobble: 0.2 })
  const whorls: Whorl[] = [
    { n: 3, rise: rng.range(28, 36), base: R * 0.08, off, jit: 8, shape: broad(1), tone: () => 'b', mark: streak },
    { n: 3, rise: rng.range(40, 48), base: R * 0.06, off: off + 60, jit: 8, shape: broad(0.92), tone: () => 'l', mark: streak },
  ]
  let centre = P(disc(cam, R * 0.27, R * 0.08, 9, rng, 0.06), 'ink', 0.92)
  const st: string[] = []
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng.r() * 0.2, rr = R * rng.range(0.3, 0.37), q = cam.proj([Math.cos(a) * rr, R * 0.1, Math.sin(a) * rr])
    st.push(circleD(q.x, q.y, rng.range(1, 1.6)))
  }
  centre += P(st.join(''), 'ink', 0.75)
  return whorled(rng, view, cam, whorls, centre, { stemTop: R * 0.1, calyx: true, markOp: 0.3, lift: R * 0.2 })
}

function daisy(rng: Rng, view: View): string {
  // a full ring of slender white rays from the edge of a domed golden disc
  const R = rng.range(18, 21), cam = camera(tiltFor(rng, view), rng.range(0.94, 1.06))
  const whorls: Whorl[] = [{
    n: 21, rise: rng.range(2, 8), base: R * 0.24, jit: 3,
    shape: () => petal(rng, R * rng.range(0.74, 0.86), R * 0.085, { belly: 0.9, wobble: 0.06 }),
    tone: () => 'cream', under: { tone: 'shade', shift: 4 },
  }]
  const centre = P(disc(cam, R * 0.27, R * 0.06, 9, rng, 0.05), 'gold', 0.97) +
    P(disc(cam, R * 0.16, R * 0.12, 8, rng, 0.1), 'amber', 0.45)
  return whorled(rng, view, cam, whorls, centre, { stemTop: R * 0.08, calyx: true, lift: R * 0.2 })
}

/* ---------- spikes ---------- */

function hyacinth(rng: Rng): string {
  // a dense spire of little starry bells, broad at the bottom, narrowing to buds
  const H = rng.range(58, 70), W = rng.range(13, 16)
  type Floret = { x: number; y: number; r: number; z: number; t: number; back: boolean }
  const florets: Floret[] = []
  const rows = 8 // sketch: 11 rows of 4 (40 florets); 8 rows of 3, slightly larger (22 florets)
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = -6 - t * H * 0.84, w = W * (1 - 0.6 * Math.pow(t, 1.2)), per = t > 0.7 ? 2 : 3
    for (let j = 0; j < per; j++) {
      const u = (j / (per - 1)) * 2 - 1, depth = 1 - Math.abs(u)
      florets.push({ x: u * w + rng.range(-2, 2), y: y + rng.range(-2, 2), r: (6.2 - 2.2 * t) * 1.3 * rng.range(0.9, 1.1), z: depth + rng.r() * 0.4, t, back: rng.chance(0.35) })
    }
  }
  florets.sort((a, b) => a.z - b.z)
  let s = P(blob(rng, W * 0.9, H * 0.36, 0.1), 'm', 0.5, `translate(0 ${f(-6 - H * 0.4)})`)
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
  // a spike of two-lipped florets, alternating sides and opening upward from the bottom: each a
  // puffed pouch, a two-lobed upper lip, a broad three-lobed lower lip and a gold boss in its mouth;
  // green-tipped buds close the spike
  const H = rng.range(60, 72), lean = rng.range(-0.1, 0.1)
  const L = new Layers()
  const n = 7, buds = 4
  const spine = (t: number): Pt => [lean * t * H + Math.sin(t * 3) * 1.5, -4 - t * H]
  for (let i = 0; i < n; i++) {
    const t = (i / (n + buds - 1)) * 1.05, [cx, cy] = spine(t), side = i % 2 ? 1 : -1, r = 10.5 * (1 - 0.4 * t)
    const put = (d: string, dx: number, dy: number, deg: number) =>
      mapD(d, (p) => { const [x, y] = placeP(dx, dy, deg)(p); return [cx + side * x, cy + y] })
    L.add(0, 'm', put(smooth(ruffle(rng, r * 1.1, r * 1.2, 2)), r * 0.1, r * 0.35, 60))          // pouch
    L.add(1, 'b', put(smooth(ruffle(rng, r * 1.4, r * 1.05, 2)), r * 0.35, -r * 0.05, 38))       // upper lip
    L.add(2, 'l', put(smooth(ruffle(rng, r * 1.6, r * 0.95, 3)), r * 0.4, r * 0.15, 128))        // lower lip
    L.add(3, 'gold', put(blob(rng, r * 0.28, r * 0.2, 0.15, 6), r * 0.72, r * 0.12, 0))
  }
  for (let j = 0; j < buds; j++) {
    const t = ((n + j) / (n + buds - 1)) * 1.02, [cx, cy] = spine(t), side = j % 2 ? 1 : -1, r = 4.6 * (1 - 0.55 * (j / buds))
    L.add(1, j < 2 ? 'l' : 'sage', mapD(blob(rng, r * 0.6, r, 0.08, 7), placeP(cx + side * r * 0.35, cy, side * 18)))
  }
  const [tx, ty] = spine(1.02)
  return line(`M0 0Q${f(tx * 0.5)} ${f(ty * 0.5)} ${f(tx)} ${f(ty)}`, 1, 'stem') +
    [0, 1, 2, 3].map((b) => L.band(b, ['m', 'b', 'l', 'sage', 'gold'], b < 3, 0.85)).join('')
}

/* ---------- registry ---------- */

type Drawer = { views: View[]; draw(rng: Rng, view: View): Drawn }
/** `k` scales the drawing about its attach point, to fit the kind into the size ladder. */
const faces = (fn: (rng: Rng, view: View) => string, k = 1): Drawer =>
  ({ views: ['side', 'three', 'top'], draw: (rng, view) => ({ svg: k === 1 ? fn(rng, view) : G(`scale(${k})`, fn(rng, view)) }) })

export const FLOWER_DRAWERS: Record<BloomKind, Drawer> = {
  tulip: { views: ['side'], draw: (rng, view) => ({ svg: tulip(rng, view) }) },
  rose: faces(rose),
  peony: faces(peony),
  cosmos: faces(cosmos),
  anemone: faces(anemone),
  daisy: faces(daisy),
  'sweet pea': faces(sweetPea, 0.7), // a small flower, smaller than a cosmos
  hyacinth: { views: ['one'], draw: (rng) => ({ svg: hyacinth(rng) }) },
  snapdragon: { views: ['one'], draw: (rng) => ({ svg: snapdragon(rng) }) },
}
