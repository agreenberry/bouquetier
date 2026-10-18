/** Daisy: a single ring of narrow pale rays around a textured gold disc. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { arc, disc, dots, group, paintWash, ring, SILHOUETTE, stem, washed, type WashLayer } from '../wash'

const PATHS: Record<string, string> = {
  ray: 'M0 2C5-1 6-28 2-68C0-76-2-76-2-68C-6-28-5-1 0 2Z',
}

function gold(rng: Rng, flat = true): string {
  if (flat) return disc(15, '#F4D57E', 0.96) + dots(14, 9, 1.45, '#EFA33E', rng, 0.72) + disc(3.4, '#E8B23C', 0.95)
  return (
    `<ellipse cx="0" cy="2" rx="18" ry="12" fill="#fff"/>` +
    `<ellipse cx="0" cy="2" rx="18" ry="12" fill="#F4D57E" fill-opacity="0.96"/>` +
    `<ellipse cx="0" cy="-2" rx="11" ry="6" fill="#EFA33E" fill-opacity="0.5"/>` +
    disc(3, '#E8B23C', 0.9)
  )
}

function pigment(colour: string): string {
  return mix(colour, '#E6D3AE', 0.34)
}

function bloom(colour: string, rng: Rng): string {
  const layers: WashLayer[] = [
    {
      rows: ring(21, 'ray', 0.98, 0.42, 0.82, { y: -6, rot: 3, sy: 1.04 }),
      after: gold(rng),
    },
  ]
  return paintWash(layers, PATHS, pigment(colour), rng, 2.4)
}

export function daisyFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 78)})`, bloom(colour.hex, rng))
}

function tooth(origin: string, angle: number): string {
  return group(`translate(${origin}) rotate(${angle}) scale(0.7)`, washed(SILHOUETTE.lance, mix(G.fern, G.sage, 0.3), 0.86))
}

export function daisyOnStem(colour: BloomColour, rng: Rng): string {
  return (
    tooth('146 206', -118) +
    tooth('158 236', 42) +
    stem('M150 124C154 190 146 256 150 328', 1.8) +
    group('translate(150 112) scale(0.68)', bloom(colour.hex, rng))
  )
}

export function daisySide(colour: BloomColour, rng: Rng): string {
  const layers: WashLayer[] = [
    {
      rows: [
        ...arc(5, 'ray', 0.7, 0.4, 0.78, -28, 28, { sy: 0.34 }),
        ...arc(4, 'ray', 0.62, 0.32, 0.84, 62, 118, { sy: 1.02 }),
        ...arc(4, 'ray', 0.62, 0.36, 0.84, 242, 298, { sy: 1.02 }),
      ],
      after: gold(rng, false),
    },
    { rows: arc(5, 'ray', 0.66, 0.35, 0.8, 156, 204, { y: 10, sy: 0.36 }) },
  ]
  return (
    stem('M140 168L140 308', 1.8) +
    group('translate(140 156)', paintWash(layers, PATHS, pigment(colour.hex), rng, 2))
  )
}
