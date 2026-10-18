/** Open anemone: one whorl of broad petals around a dark eye. */
import type { BloomColour } from '../colour'
import { G, INK, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { arc, disc, dots, group, paintWash, ring, SILHOUETTE, stem, washed, type WashLayer } from '../wash'

const PATHS: Record<string, string> = {
  broad: 'M0 8C30-6 48-26 32-58C18-74 2-80-10-66C-26-78-50-50-38-26C-48-6-26 6 0 8Z',
}

function eye(rx = 16, ry = rx): string {
  const plate =
    rx === ry
      ? disc(rx, INK, 0.94) + disc(rx * 0.48, mix(INK, '#8BA0D2', 0.38), 0.92)
      : `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="#fff"/><ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="${INK}" fill-opacity="0.94"/>`
  return plate
}

function bloom(colour: string, rng: Rng): string {
  const layers: WashLayer[] = [
    {
      rows: ring(7, 'broad', 1.02, 0.16, 0.76, { y: -6, rot: -8, heart: 0.14, sy: 1.02 }),
      after: dots(16, 26, 1.8, INK, rng, 0.78) + eye(),
    },
  ]
  return paintWash(layers, PATHS, colour, rng, 4)
}

export function anemoneFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 70)})`, bloom(colour.hex, rng))
}

function divided(origin: string, angle: number, sc: number): string {
  const bit = (rot: number, fill: string) =>
    group(`translate(0 22) rotate(${rot}) scale(0.8)`, washed(SILHOUETTE.lobe, fill, 0.88))
  return group(
    `translate(${origin}) rotate(${angle}) scale(${sc})`,
    stem('M0 0L0 22', 1.15) + bit(-36, mix(G.fern, G.stem, 0.2)) + bit(8, G.fern) + bit(40, mix(G.fern, G.sage, 0.35)),
  )
}

export function anemoneOnStem(colour: BloomColour, rng: Rng): string {
  return (
    divided('134 210', -138, 1.05) +
    divided('168 236', 150, 0.9) +
    stem('M150 128C158 190 138 250 152 328', 2.1) +
    group('translate(150 112) scale(0.72)', bloom(colour.hex, rng))
  )
}

export function anemoneSide(colour: BloomColour, rng: Rng): string {
  const dome = `<ellipse cx="0" cy="-8" rx="18" ry="11" fill="#fff"/><ellipse cx="0" cy="-8" rx="18" ry="11" fill="${INK}" fill-opacity="0.93"/>`
  const layers: WashLayer[] = [
    {
      rows: [
        ...arc(2, 'broad', 1.15, 0.14, 0.78, 70, 110, { y: 2, sy: 0.85 }),
        ...arc(2, 'broad', 1.15, 0.18, 0.78, 250, 290, { y: 2, sy: 0.85 }),
        ...arc(3, 'broad', 0.85, 0.28, 0.66, -40, 40, { y: -8, sy: 0.5 }),
      ],
      after: dome,
    },
  ]
  return (
    stem('M140 176L140 308', 2.2) +
    group('translate(140 158)', paintWash(layers, PATHS, colour.hex, rng, 3))
  )
}
