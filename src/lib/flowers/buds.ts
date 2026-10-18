/** A closed bud: one pointed wash, two sepals, and the bud lifted on a stem. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { group, SILHOUETTE, stem, veined, washed } from '../wash'

const BUD = 'M0 10C16-4 18-30 5-56C1-64-5-64-5-56C-18-30-16-4 0 10Z'

function head(colour: string, squeeze: number): string {
  return group(
    `scale(${squeeze} 1)`,
    group('rotate(-24) translate(0 6) scale(0.72)', washed(SILHOUETTE.sepal, G.fern, 0.9)) +
      group('rotate(26) translate(0 6) scale(0.72)', washed(SILHOUETTE.sepal, mix(G.fern, G.sage, 0.35), 0.88)) +
      veined(BUD, mix(colour, '#FFFFFF', 0.06), 0.9, 'M0 6L0 -46'),
  )
}

export function budsHead(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 30)}) rotate(${f2(rng.range(-3, 3))})`, head(colour.hex, 1))
}

export function budsBloom(colour: BloomColour, rng: Rng): string {
  return budsHead(36, colour, rng)
}

export function budsOnStem(colour: BloomColour, rng: Rng): string {
  return (
    group('translate(176 214) rotate(18) scale(0.85)', veined(SILHOUETTE.lance, mix(G.sage, G.fern, 0.2), 0.88)) +
    stem('M150 328C156 240 146 170 150 108', 1.7) +
    group('translate(150 96)', budsHead(40, colour, rng))
  )
}

export function budsSide(colour: BloomColour, rng: Rng): string {
  return (
    stem('M140 308L140 128', 1.7) +
    group(`translate(140 112) rotate(${f2(rng.range(-4, 4))})`, group('scale(1.15)', head(colour.hex, 0.62))) +
    group('translate(168 210) rotate(12) scale(0.22 0.9)', veined(SILHOUETTE.lance, G.fern, 0.86))
  )
}
