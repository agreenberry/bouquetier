/** Tight cupped ranunculus: smooth round petals and a green button. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import {
  arc,
  disc,
  group,
  paintWash,
  ring,
  SILHOUETTE,
  stem,
  washed,
  type WashLayer,
} from '../wash'

const PATHS: Record<string, string> = {
  broad: 'M0 6C22-8 34-24 18-42C10-52-2-54-12-44C-20-52-34-34-26-18C-36-2-18 4 0 6Z',
  round: 'M0 4C16-4 22-22 10-40C4-50-4-52-10-42C-16-50-28-32-20-16C-28 0-14 2 0 4Z',
  cup: 'M0 3C12-2 16-16 8-30C3-38-4-38-7-30C-12-36-18-20-14-10C-18 0-10 2 0 3Z',
}

function button(): string {
  return (
    disc(8.5, G.fern, 0.94) +
    disc(4.6, mix(G.fern, '#D5E2B8', 0.65), 0.96) +
    disc(2, '#E4D48A', 0.9)
  )
}

function bloom(colour: string, rng: Rng): string {
  const layers: WashLayer[] = [
    {
      rows: [
        ...ring(5, 'broad', 1.06, 0.62, 0.7, { y: -12, rot: -8, sy: 1.04 }),
        ...ring(5, 'round', 0.98, 0.5, 0.68, { y: -11, rot: 28, sy: 1.08 }),
      ],
    },
    { rows: ring(8, 'round', 0.72, 0.28, 0.76, { y: -5, rot: 10, heart: 0.16, sy: 0.78 }) },
    { rows: ring(6, 'cup', 0.44, 0.08, 0.82, { y: -2, rot: 16, heart: 0.12 }), after: button() },
  ]
  return paintWash(layers, PATHS, colour, rng)
}

export function ranunculusFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 58)})`, bloom(colour.hex, rng))
}

function lobed(origin: string, angle: number, sc: number): string {
  const lobe = (tr: string, fill: string) => group(tr, washed(SILHOUETTE.lobe, fill, 0.9))
  return group(
    `translate(${origin}) rotate(${angle}) scale(${sc})`,
    stem('M0 0L0 26', 1.25) +
      lobe('translate(0 26) rotate(-50) scale(0.95)', mix(G.fern, G.stem, 0.22)) +
      lobe('translate(0 28) rotate(-4) scale(1.08)', G.fern) +
      lobe('translate(0 26) rotate(44) scale(0.88)', mix(G.fern, G.sage, 0.4)),
  )
}

export function ranunculusOnStem(colour: BloomColour, rng: Rng): string {
  return (
    lobed('142 188', -152, 1) +
    lobed('160 224', 146, 0.84) +
    stem('M150 124C162 186 132 246 154 328', 2.2) +
    group('translate(150 108) scale(0.78)', bloom(colour.hex, rng))
  )
}

export function ranunculusSide(colour: BloomColour, rng: Rng): string {
  const layers: WashLayer[] = [
    { rows: arc(6, 'broad', 1.02, 0.58, 0.76, -78, 78, { y: -18, sy: 1.08 }) },
    { rows: arc(5, 'round', 0.78, 0.28, 0.8, -52, 52, { y: -8, heart: 0.16, sy: 0.92 }) },
    {
      rows: arc(3, 'cup', 0.5, 0.1, 0.84, -24, 24, { y: -2, heart: 0.1 }),
      after: group('translate(0 -12)', button()),
    },
  ]
  const sepals = [-42, -14, 14, 42]
    .map((rot) =>
      group(`rotate(${180 + rot}) translate(0 -2) scale(1.25)`, washed(SILHOUETTE.sepal, G.fern, 0.9)),
    )
    .join('')
  return (
    stem('M140 188L140 308', 2.3) +
    group('translate(140 156)', sepals + paintWash(layers, PATHS, colour.hex, rng, 2.5))
  )
}
