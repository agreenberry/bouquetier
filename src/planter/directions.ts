import type { Role } from '../types.js'
import type { Rng } from '../rng.js'

const D = Math.PI / 180

/** Signed shortest turn from one angle to another, in (-180, 180]. */
export const turnTo = (from: number, to: number): number => {
  const t = (((to - from) % 360) + 540) % 360 - 180
  return t === -180 ? 180 : t
}

/**
 * How many degrees past the edge line each kind of piece must leave: a plant points within 90 - MIN_OUT degrees of
 * its edge's outward normal, so it grows out from the frame rather than along it. A leaf, set off its own stem, may lean further.
 */
export const MIN_OUT: Record<'greenery' | 'filler' | 'bloom' | 'leaf', number> = { greenery: 30, filler: 30, bloom: 30, leaf: 15 }
/** Greenery that may hang under an edge facing down (blooms and fillers grow straight out, which there is down). */
export const DRAPERS: ReadonlySet<string> = new Set(['tendril', 'eucalyptus', 'olive'])

const PULL: Record<string, [number, number]> = { greenery: [.55, .85] }
/** How far (degrees, either way) a bloom or filler may stray from straight out; its stem's bow adds the softness. */
export const STRAY: Record<'bloom' | 'filler', number> = { bloom: 12, filler: 10 }

/**
 * Straight out from the box: the edge's normal. At a corner, the growth normal held within the corner's own
 * quarter (between its two edge normals), so the knot still fans round the corner but never past it.
 */
export function straightOut(normal: number, normals: number[]): number {
  if (normals.length < 2) return normals[0] ?? normal
  const [a, b] = normals, half = turnTo(a, b) / 2, mid = a + half
  const off = turnTo(mid, normal)
  return mid + Math.max(-Math.abs(half), Math.min(Math.abs(half), off))
}

/**
 * Growth direction by habit. Blooms and fillers grow straight out from the box, give or take STRAY. Greenery grows
 * up (-90), leaning toward the edge normal, and out from the frame (within its cone, see MIN_OUT); only under an
 * edge that faces down do drapers hang. Nothing points further below horizontal than its edge faces.
 */
export function habit(rng: Rng, role: Role, kind: string, normal: number, normals: number[]): number {
  const sd = -90
  // what may hang or droop is judged by the box's own edges: a knot's piece leans its growth normal off the corner's
  // diagonal, so `normal` can face down where the corner doesn't. `nd` is the edge facing furthest down.
  const nd = normals.reduce((m, n) => (Math.sin(n * D) > Math.sin(m * D) ? n : m), normals[0] ?? normal)
  const low = Math.max(0, Math.sin(nd * D))
  let dir: number
  if (role === 'bloom' || role === 'filler') dir = straightOut(normal, normals) + rng.range(-STRAY[role], STRAY[role])
  else {
    if (DRAPERS.has(kind) && low > .7 && rng.chance(.6)) {
      // tilt toward the side this piece faces, away from the box. cos(90°) is ~6e-17, not 0: compare with a
      // tolerance so a bottom edge's drapers tilt either way
      const c = Math.cos(normal * D)
      return 90 - (Math.abs(c) < 1e-9 ? (rng.chance(.5) ? 1 : -1) : c) * rng.range(10, 45)
    }
    const [a, b] = PULL[role] ?? PULL.greenery
    dir = sd + turnTo(sd, normal + rng.range(-25, 25)) * rng.range(a, b)
  }
  // out from the frame: a lean past the cone (sideways along a bottom edge, say) is redrawn inside it, on the same side
  // (blooms and fillers already point straight out, within their corner's quarter)
  if (role !== 'bloom' && role !== 'filler') {
    const cone = 90 - (MIN_OUT[role as keyof typeof MIN_OUT] ?? MIN_OUT.greenery)
    const off = turnTo(normal, dir)
    if (Math.abs(off) > cone) dir = normal + Math.sign(off) * rng.range(.6, 1) * cone
  }
  // no drooping: reflect up across the lowest allowed line, on the side `nd` faces. On an edge that line lies between
  // this direction and the normal, so the reflection never leaves the cone.
  if (low <= .7 && Math.sin(dir * D) > low) {
    const line = Math.asin(low) / D
    dir = 2 * (Math.cos(nd * D) >= 0 ? line : 180 - line) - dir
  }
  return dir
}

/** How many degrees past the edge line a direction leaves the box (best over the allowed normals). */
export function outBy(dir: number, normals: number[]): number {
  let best = -Infinity
  for (const n of normals) best = Math.max(best, 90 - Math.abs(turnTo(n, dir)))
  return best
}

/** Never into the box: a direction must leave by at least `min` degrees. */
export function clampOut(dir: number, normals: number[], min: number): number {
  if (outBy(dir, normals) >= min) return dir
  let best = dir
  let bestTurn = Infinity
  for (const n of normals) for (const side of [-1, 1]) {
    const cand = n + side * (90 - min)
    const t = Math.abs(turnTo(dir, cand))
    if (t < bestTurn) { bestTurn = t; best = cand }
  }
  return best
}

/** True when a plant curling toward its own +x side curls away from the box. */
export function curlsRight(dir: number, normals: number[]): boolean {
  return Math.max(...normals.map((n) => Math.cos((dir + 90 - n) * D))) > 0
}

/** True when a direction points further below horizontal than the box's edges allow (see habit). */
export function droops(dir: number, normals: number[]): boolean {
  const low = Math.max(0, ...normals.map((n) => Math.sin(n * D)))
  return low <= .7 && Math.sin(dir * D) > low + 1e-9
}
