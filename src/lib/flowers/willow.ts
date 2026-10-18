/** Willow: long narrow leaves that lean away from the stem. */
import { G, mix } from '../colour'
import { f2, qpt, qtan } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { group, leafWash, qStem, SILHOUETTE, stem, veined } from '../wash'

type AngleClamp = (angle: number) => number

function blade(length: number, fill: string, narrow = 1): string {
  return group(
    `scale(${f2(narrow)} ${f2(length / 78)})`,
    veined(SILHOUETTE.needle, fill, 0.88, 'M0 -4L0 -64'),
  )
}

export function willowSprig(b0: Point, c0: Point, end: Point, rng: Rng, clamp: AngleClamp): string {
  let marks = qStem(b0, c0, end, 0.95)
  const n = rng.int(5, 7)
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const t = 0.35 + 0.63 * u
    const p = qpt(b0, c0, end, t)
    const a = qtan(b0, c0, end, t)
    const side = i % 2 ? 1 : -1
    const length = 34 - 14 * u
    marks += group(
      `translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(clamp(a + 90 + side * 34))})`,
      blade(length, mix(G.sage, G.fern, rng.range(0, 0.5))),
    )
  }
  return marks
}

function plate(n: number, rng: Rng, droop: number, narrow: number, dye?: string): string {
  let marks = stem('M150 36C142 140 160 230 148 318', 1.8)
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1)
    const y = 70 + u * 200
    const side = i % 2 ? 1 : -1
    const length = 78 - u * 30
    const rot = side * droop
    marks += group(
      `translate(${f2(150)} ${f2(y)}) rotate(${f2(rot + rng.range(-6, 6))})`,
      blade(length, leafWash(mix(G.sage, G.fern, rng.range(0, 0.45)), dye), narrow),
    )
  }
  return marks
}

export function willowBloom(rng: Rng, dye?: string): string {
  return plate(5, rng, 48, 1, dye)
}

export function willowOnStem(rng: Rng, dye?: string): string {
  return plate(7, rng, 42, 1, dye)
}

export function willowSide(rng: Rng, dye?: string): string {
  return plate(7, rng, 18, 0.35, dye)
}
