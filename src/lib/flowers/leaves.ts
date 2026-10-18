/** Leaf sprigs: three lance leaves, then the same sprig carried on a stem. */
import { G, mix } from '../colour'
import { clampUp, f2 } from '../geometry'
import type { Rng } from '../rng'
import { group, leafWash, SILHOUETTE, stem, veined } from '../wash'

function lance(rot: number, sc: number, fill: string): string {
  return group(`rotate(${f2(rot)}) scale(${f2(sc)})`, veined(SILHOUETTE.lance, fill, 0.9, 'M0 6L1 58'))
}

export function leafSprig(x: number, y: number, R: number, tilt: number, rng: Rng, dye?: string): string {
  return [-30, 2, 32]
    .map((offset) =>
      group(
        `translate(${f2(x)} ${f2(y)})`,
        lance(
          clampUp(tilt + offset + rng.range(-7, 7)),
          R / 40,
          leafWash(mix(G.sage, G.fern, rng.range(0, 0.5)), dye),
        ),
      ),
    )
    .join('')
}

export function leavesBloom(rng: Rng, dye?: string): string {
  return leafSprig(0, 8, 28, 0, rng, dye)
}

export function leavesOnStem(rng: Rng, dye?: string): string {
  return (
    stem('M150 328C156 250 140 190 150 108', 1.7) +
    leafSprig(150, 196, 34, -70, rng, dye) +
    leafSprig(148, 132, 30, 20, rng, dye)
  )
}

export function leavesSide(rng: Rng, dye?: string): string {
  const blade = (y: number, rot: number, sc: number) =>
    group(
      `translate(140 ${f2(y)}) rotate(${rot}) scale(0.28 ${f2(sc)})`,
      veined(SILHOUETTE.lance, leafWash(mix(G.sage, G.fern, rng.range(0, 0.4)), dye), 0.88, 'M0 6L1 58'),
    )
  return stem('M140 308L140 96', 1.7) + blade(230, 78, 1.05) + blade(180, 102, 0.9) + blade(132, 70, 0.8)
}
