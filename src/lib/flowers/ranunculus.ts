/** Packed ranunculus: round petals in offset whorls, a small gold eye. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { FACE_LAYERS, PETAL_PATH, SIDE_LAYERS, type SpiralLayer } from './ranunculus-layout'
import { blob, group, paintWash, stem, washed, type WashLayer } from '../wash'

const LOBE =
  'M0 3C9-2 12-18 5-36C2-44-3-42-4-34C-8-42-12-22-8-8C-14 2-6 8 0 3Z'

function eye(): string {
  return blob(0.4, -0.6, 3.2, 2.8, '#E6A322', 0.98) + blob(0.6, -0.8, 1.3, 1.1, '#C56E10', 0.95)
}

function sheets(layers: SpiralLayer[]): WashLayer[] {
  return layers.map((layer) => ({
    rows: layer.rows,
    at: layer.at,
    after: layer.eye ? eye() : undefined,
  }))
}

function spiral(layers: SpiralLayer[], dye: string, rng: Rng, spin: number): string {
  return paintWash(sheets(layers), PETAL_PATH, dye, rng, spin)
}

export function ranunculusFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 86)})`, spiral(FACE_LAYERS, colour.hex, rng, 1.8))
}

function sepal(rot: number, sc: number): string {
  return group(`rotate(${rot}) translate(0 46) scale(${sc})`, washed(LOBE, G.fern, 0.92))
}

function calyx(): string {
  return sepal(-18, 0.85) + sepal(16, 1) + sepal(48, 0.8)
}

function sprig(origin: string, angle: number, sc: number): string {
  const bit = (rot: number, fill: string, s: number) =>
    group(`translate(0 22) rotate(${rot}) scale(${s})`, washed(LOBE, fill, 0.9))
  return group(
    `translate(${origin}) rotate(${angle}) scale(${sc})`,
    stem('M0 0L0 22', 1.15) +
      bit(-46, mix(G.fern, G.stem, 0.3), 0.95) +
      bit(-10, G.fern, 1.2) +
      bit(26, mix(G.fern, G.sage, 0.28), 1) +
      bit(52, mix(G.sage, G.fern, 0.15), 0.8),
  )
}

export function ranunculusOnStem(colour: BloomColour, rng: Rng): string {
  const head = group(
    'translate(154 116) rotate(-12) scale(0.62 0.56)',
    spiral(FACE_LAYERS, colour.hex, rng, 1.8),
  )
  return (
    sprig('122 208', -148, 1.05) +
    sprig('176 246', 152, 0.92) +
    sprig('146 258', -28, 0.68) +
    stem('M154 136C170 198 130 252 156 328', 1.9) +
    head
  )
}

export function ranunculusSide(colour: BloomColour, rng: Rng): string {
  const cup = group(
    'translate(140 168) rotate(-8) scale(0.96)',
    calyx() + spiral(SIDE_LAYERS, colour.hex, rng, 1.2),
  )
  return stem('M140 214C148 258 132 292 146 332', 1.9) + cup
}
