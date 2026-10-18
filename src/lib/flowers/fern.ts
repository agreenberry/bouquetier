/** Fern: paired pinnae along a rachis, full-face and edge-on. */
import { G, mix } from '../colour'
import { f2, qpt, qtan } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { group, leafWash, qStem, stem, veined } from '../wash'

const PINNA = 'M0 1C4-1 5-18 2-36C0-42-1-42-2-36C-5-18-4-1 0 1Z'

export type AngleClamp = (angle: number) => number

function pinna(length: number, fill: string): string {
  return group(`scale(${f2(length / 42)})`, veined(PINNA, fill, 0.9, 'M0 0L0 -32'))
}

export function fernSprig(b0: Point, c0: Point, end: Point, rng: Rng, clamp: AngleClamp): string {
  let marks = qStem(b0, c0, end, 0.95)
  const n = rng.int(11, 15)
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const t = 0.32 + 0.66 * u
    const p = qpt(b0, c0, end, t)
    const a = qtan(b0, c0, end, t)
    const length = 26 * (1 - 0.75 * u) + 4
    for (const side of [-1, 1]) {
      marks += group(
        `translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(clamp(a + 90 + side * 58))})`,
        pinna(length, mix(G.fern, G.sage, rng.range(0, 0.4))),
      )
    }
  }
  const tip = clamp(qtan(b0, c0, end, 1) + 90)
  marks += group(`translate(${f2(end.x)} ${f2(end.y)}) rotate(${f2(tip)})`, pinna(10, G.fern))
  return marks
}

function frond(pairs: number, longest: number, rng: Rng, edge: number, dye?: string): string {
  let marks = stem('M112 308C120 190 102 90 114 28', 1.8)
  for (let i = 0; i < pairs; i++) {
    const u = i / Math.max(1, pairs - 1)
    const y = 42 + u * 246
    const length = 10 + u * longest
    for (const side of [-1, 1]) {
      marks += group(
        `translate(114 ${f2(y)}) rotate(${side * 56}) scale(${f2(edge)} 1)`,
        pinna(length, leafWash(mix(G.fern, G.sage, rng.range(0, 0.35)), dye)),
      )
    }
  }
  return marks
}

export function fernBloom(rng: Rng, dye?: string): string {
  let marks = stem('M110 236C116 150 104 70 112 28', 2)
  for (let i = 0; i < 5; i++) {
    const u = i / 4
    const y = 40 + u * 176
    const length = 34 + u * 48
    for (const side of [-1, 1]) {
      marks += group(
        `translate(112 ${f2(y)}) rotate(${side * 52})`,
        pinna(length, leafWash(mix(G.fern, G.sage, rng.range(0, 0.3)), dye)),
      )
    }
  }
  return marks
}

export function fernOnStem(rng: Rng, dye?: string): string {
  return frond(12, 78, rng, 1, dye)
}

export function fernSide(rng: Rng, dye?: string): string {
  return frond(12, 78, rng, 0.22, dye)
}
