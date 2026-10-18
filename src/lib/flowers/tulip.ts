/** Tulip cup: overlapping tepals, a clasping leaf, and a narrower profile. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { group, paintWash, SILHOUETTE, stem, veined, type WashLayer, type WashRow } from '../wash'

const PATHS: Record<string, string> = {
  back: 'M0 34C42 20 48-30 16-72C4-54-4-54-16-72C-48-30-42 20 0 34Z',
  left: 'M6 38C-30 32-54-6-34-60C-16-34-2-6 12 10Z',
  right: 'M-6 38C30 32 54-6 34-60C16-34 2-6-12 10Z',
  edge: 'M0 36C18 24 20-26 6-70C0-46-4-36-10-64C-24-18-16 26 0 36Z',
  lip: 'M2 42C24 30 26-4 6-46C-2-16-4 8 2 42Z',
  slit: 'M-4 24C-10-8-6-46 0-58C6-46 10-8 4 24Z',
}

const FRONT: WashRow[] = [
  [0, 0, 0, 1, 1, 'back', 0.22, 0.76, 0.18],
  [0, 0, 0, 1, 1, 'left', 0.06, 0.86, 0.1],
  [0, 0, 0, 1, 1, 'right', 0.3, 0.84, 0.08],
]

const PROFILE: WashRow[] = [
  [0, 0, 0, 0.78, 1.04, 'back', 0.34, 0.7, 0.12],
  [0, 0, 0, 1.02, 1.04, 'edge', 0.08, 0.86, 0.2],
  [0, 0, 0, 0.9, 0.98, 'lip', 0.02, 0.9, 0.14],
]

function cup(colour: string, rng: Rng, rows: WashRow[], slit = false): string {
  const layers: WashLayer[] = [
    {
      rows,
      after: slit ? `<path d="${PATHS.slit}" fill="${mix(colour, '#2B3046', 0.45)}" fill-opacity="0.55"/>` : '',
    },
  ]
  return paintWash(layers, PATHS, colour, rng, 1.2)
}

export function tulipFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 58)})`, cup(colour.hex, rng, FRONT))
}

function clasp(): string {
  return group(
    'translate(172 196) rotate(16) scale(1.25)',
    veined(SILHOUETTE.lance, mix(G.sage, G.fern, 0.15), 0.9, 'M0 8L2 60'),
  )
}

export function tulipOnStem(colour: BloomColour, rng: Rng): string {
  return (
    clasp() +
    stem('M150 148C156 206 146 262 152 328', 2.15) +
    group('translate(150 132) scale(0.92)', cup(colour.hex, rng, FRONT))
  )
}

export function tulipSide(colour: BloomColour, rng: Rng): string {
  return (
    group('translate(146 214) rotate(16) scale(0.95)', veined(SILHOUETTE.lance, G.fern, 0.86, 'M0 8L1 52')) +
    stem('M140 156L142 308', 2.2) +
    group('translate(140 138) scale(0.96)', cup(colour.hex, rng, PROFILE, true))
  )
}
