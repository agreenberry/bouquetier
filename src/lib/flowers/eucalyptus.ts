/** Eucalyptus: opposite round leaves, silvery, and the same stem seen edge-on. */
import { G, mix } from '../colour'
import { f2, qpt, qtan } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { blob, group, leafWash, qStem, stem } from '../wash'

function roundLeaf(r: number, fill: string, squash = 0.86): string {
  return (
    blob(0, 0, r, r * squash, fill, 0.88) +
    `<path d="M0 ${f2(r * 0.55)}L0 ${f2(-r * 0.6)}" fill="none" stroke="${G.stem}" stroke-width="0.6" opacity="0.35" stroke-linecap="round"/>`
  )
}

export function eucalyptusSprig(b0: Point, c0: Point, end: Point, rng: Rng): string {
  let marks = qStem(b0, c0, end, 0.95)
  const n = rng.int(7, 10)
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const t = 0.3 + 0.7 * u
    const p = qpt(b0, c0, end, t)
    const a = qtan(b0, c0, end, t)
    const pr = ((a + 90) * Math.PI) / 180
    const side = i % 2 ? 1 : -1
    const r = 10 * (1 - 0.45 * u)
    const x = p.x + Math.cos(pr) * side * r * 0.9
    const y = p.y + Math.sin(pr) * side * r * 0.9
    const fill = mix(G.sage, '#D5DDD0', rng.range(0, 0.35))
    marks += group(`translate(${f2(x)} ${f2(y)})`, roundLeaf(r, fill))
  }
  return marks
}

function plate(n: number, rng: Rng, squash: number, dye?: string): string {
  let marks = stem('M140 308C148 210 132 120 140 36', 1.8)
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1)
    const y = 58 + u * 220
    const side = i % 2 ? 1 : -1
    const r = 28 * (1 - 0.55 * u) + 8
    const fill = leafWash(mix(G.sage, '#E3E8DC', rng.range(0, 0.4)), dye)
    marks += group(`translate(${f2(140 + side * r * 0.75)} ${f2(y)})`, roundLeaf(r, fill, squash))
  }
  return marks
}

export function eucalyptusBloom(rng: Rng, dye?: string): string {
  return plate(5, rng, 0.86, dye)
}

export function eucalyptusOnStem(rng: Rng, dye?: string): string {
  return plate(9, rng, 0.86, dye)
}

export function eucalyptusSide(rng: Rng, dye?: string): string {
  return plate(9, rng, 0.2, dye)
}
