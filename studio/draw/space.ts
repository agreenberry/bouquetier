import type { Rng } from '../../src/rng'
import type { View } from '../../src/types'
import { P, PG, type Fixed, type Tone } from './paint'
import { mapD, smooth, type Pt } from './shapes'

/**
 * A little 3D for heads that have depth: a flower's axis is +y, and the camera looks at it tipped
 * toward us by `tilt` (side ≈ 15°, three-quarter ≈ 45°, top = 90°). Flat petal outlines (base at
 * (0,0), growing toward −y, as `petal`/`ruffle` draw them) are laid into that space point by point,
 * so they foreshorten as a real petal would instead of being squashed as a whole.
 */
export type V3 = [number, number, number]
const D = Math.PI / 180

export type Cam = { proj: (p: V3) => { x: number; y: number; z: number }; st: number; ct: number }

export function camera(tiltDeg: number, sx = 1): Cam {
  const ct = Math.cos(tiltDeg * D), st = Math.sin(tiltDeg * D)
  return { ct, st, proj: ([x, y, z]) => ({ x: x * sx, y: -(y * ct - z * st), z: z * ct + y * st }) }
}

export const tiltFor = (rng: Rng, view: View) =>
  view === 'top' ? rng.range(78, 90) : view === 'three' ? rng.range(38, 50) : rng.range(10, 18)

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** A petal's frame: it leaves the axis at heading `th` (deg), rising `rise` degrees above the face. */
export function frame(th: number, rise: number) {
  const t = th * D, r = rise * D
  const dir: V3 = [Math.cos(r) * Math.sin(t), Math.sin(r), Math.cos(r) * Math.cos(t)]
  const side: V3 = [Math.cos(t), 0, -Math.sin(t)]
  return { dir, side }
}

/** Lay a flat outline into space from `origin` along `dir`, its width along `side`; screen path and depth. */
export function lay(cam: Cam, d: string, origin: V3, dir: V3, side: V3): { d: string; z: number } {
  const out = mapD(d, ([x, y]): Pt => {
    const q = cam.proj(add(add(origin, dir, -y), side, x))
    return [q.x, q.y]
  })
  return { d: out, z: cam.proj(add(origin, dir, 6)).z }
}

/** A circle of radius r at height h on the axis, seen by the camera (an ellipse when tipped). */
export function disc(cam: Cam, r: number, h: number, n = 10, rng?: Rng, wob = 0): string {
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = rng ? 1 + rng.range(-wob, wob) : 1
    const q = cam.proj([Math.cos(a) * r * k, h, Math.sin(a) * r * k])
    pts.push([q.x, q.y])
  }
  return smooth(pts)
}

/**
 * Paths collected into bands (paint order) and tones, so many petals cost a few shapes. A band's
 * paths of one tone are one <path>: with `gap`, the paper hairline still outlines every petal.
 */
export class Layers {
  private bands = new Map<number, Map<string, string[]>>()
  add(band: number, tone: Tone | Fixed, d: string) {
    const b = this.bands.get(band) ?? new Map<string, string[]>()
    this.bands.set(band, b)
    b.set(tone, [...(b.get(tone) ?? []), d])
  }
  keys(): number[] { return [...this.bands.keys()] }
  /** One band's paths, darkest tone first; with `gap` each is a solid patch with a paper hairline. */
  band(band: number, order: (Tone | Fixed)[], gap: boolean, op = 0.95): string {
    const b = this.bands.get(band)
    let s = ''
    for (const tone of order) {
      const ds = b?.get(tone)
      if (ds?.length) s += gap ? PG(ds.join(''), tone) : P(ds.join(''), tone, op)
    }
    return s
  }
}

