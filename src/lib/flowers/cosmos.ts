/** Cosmos: eight notched rays and a raised disc, with air between the petals. */
import type { BloomColour } from '../colour'
import { G, hue, INK, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { arc, disc, dots, group, paintWash, ring, SILHOUETTE, stem, washed, type WashLayer } from '../wash'

const PATHS: Record<string, string> = {
  ray: 'M0 4C11-2 16-28 12-56C9-68 5-72 2-62L0-78L-2-62C-5-72-9-68-12-56C-16-28-11-2 0 4Z',
}

function centreFill(colour: BloomColour, rng: Rng): string {
  const h = hue(colour.hex)
  if (colour.id.startsWith('butter') || colour.id.startsWith('marigold')) return rng.pick([G.stem, '#A3303E'])
  if (h === null) return '#F4D57E'
  if (h > 180 && h < 300) return rng.pick(['#F4D57E', '#EFA33E'])
  return rng.pick([G.stem, '#F4D57E'])
}

function eye(colour: BloomColour, rng: Rng, r = 12): string {
  const fill = centreFill(colour, rng)
  return disc(r, fill, 0.95) + dots(8, r * 0.48, r * 0.16, mix(fill, INK, 0.3), rng, 0.8)
}

function bloom(colour: BloomColour, rng: Rng): string {
  const layers: WashLayer[] = [
    {
      rows: ring(8, 'ray', 1, 0.14, 0.74, { y: -4, rot: 6, heart: 0.2, sy: 1.04 }),
      after: eye(colour, rng),
    },
  ]
  return paintWash(layers, PATHS, colour.hex, rng, 3.5)
}

export function cosmosFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 82)})`, bloom(colour, rng))
}

function slender(origin: string, angle: number): string {
  return group(
    `translate(${origin}) rotate(${angle}) scale(0.48)`,
    washed(SILHOUETTE.needle, mix(G.fern, G.sage, 0.25), 0.86),
  )
}

export function cosmosOnStem(colour: BloomColour, rng: Rng): string {
  return (
    slender('150 198', -48) +
    slender('150 232', 36) +
    stem('M150 120C156 188 142 252 150 328', 1.7) +
    group('translate(150 108) scale(0.7)', bloom(colour, rng))
  )
}

export function cosmosSide(colour: BloomColour, rng: Rng): string {
  const fill = centreFill(colour, rng)
  const dome = `<ellipse cx="0" cy="-10" rx="12" ry="8" fill="#fff"/><ellipse cx="0" cy="-10" rx="12" ry="8" fill="${fill}" fill-opacity="0.95"/>`
  const layers: WashLayer[] = [
    {
      rows: [
        ...arc(2, 'ray', 0.72, 0.18, 0.7, -24, 24, { y: -4, sy: 0.32 }),
        ...arc(2, 'ray', 0.78, 0.1, 0.8, 72, 108, { sy: 1.08 }),
        ...arc(2, 'ray', 0.78, 0.14, 0.8, 252, 288, { sy: 1.08 }),
      ],
      after: dome,
    },
  ]
  return (
    slender('140 214', -36) +
    stem('M140 150C144 210 136 260 140 308', 1.7) +
    group('translate(140 148)', paintWash(layers, PATHS, colour.hex, rng, 2.5))
  )
}
