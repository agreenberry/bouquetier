import type { Role, Size } from '../types'
import type { Rng } from '../rng'
import type { Resolved } from './options'

const D = Math.PI / 180

/** Signed shortest turn from one angle to another, in (-180, 180]. */
export const turnTo = (from: number, to: number): number => {
  const t = (((to - from) % 360) + 540) % 360 - 180
  return t === -180 ? 180 : t
}

export const MIN_OUT: Record<'greenery' | 'filler' | 'bloom', number> = { greenery: 15, filler: 10, bloom: 0 }
export const DRAPERS: ReadonlySet<string> = new Set(['tendril', 'buds', 'eucalyptus', 'olive', 'sweet pea', "baby's breath"])

const PULL: Record<string, [number, number]> = { bloom: [.28, .7], filler: [.35, .7], greenery: [.55, .85] }

/** Growth direction by habit: plants grow up (-90), leaning toward the edge normal; some drapers hang. */
export function habit(rng: Rng, role: Role, kind: string, normal: number, normals: number[]): number {
  void normals
  const sd = -90
  const s = Math.sin(normal * D)
  if (DRAPERS.has(kind) && s > -.7 && rng.chance(s > .7 ? .6 : .25)) {
    // cos(90°) is ~6e-17, not 0: compare with a tolerance so a bottom edge's drapers tilt either way
    const c = Math.cos(normal * D)
    return 90 + (Math.abs(c) < 1e-9 ? (rng.chance(.5) ? 1 : -1) : c) * rng.range(10, 45)
  }
  const [a, b] = PULL[role] ?? PULL.greenery
  const pull = rng.range(a, b)
  return sd + turnTo(sd, normal + rng.range(-25, 25)) * pull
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

/** Blooms turn their faces loosely toward the sun. `rot` has the head pointing -y (rot = dir + 90). */
export function faceSun(rng: Rng, rot: number, sunAngle: number | undefined): number {
  if (sunAngle === undefined) return rot
  const turn = turnTo(rot, sunAngle + 90) * rng.range(.25, .5) + rng.range(-14, 14)
  return rot + Math.max(-40, Math.min(40, turn))
}

const SUN_DIRS = { top: -90, 'top-right': -45, right: 0, 'bottom-right': 45, bottom: 90, 'bottom-left': 135, left: 180, 'top-left': -135 }

export function sunAngleAt(sun: Resolved['sun'], x: number, y: number, size: Size): number | undefined {
  if (!sun) return undefined
  if (typeof sun === 'string') return SUN_DIRS[sun]
  return Math.atan2(sun.y * size.height - y, sun.x * size.width - x) / D
}

/** True when a plant curling toward its own +x side curls away from the box. */
export function curlsRight(dir: number, normals: number[]): boolean {
  return Math.max(...normals.map((n) => Math.cos((dir + 90 - n) * D))) > 0
}
