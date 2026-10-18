/* Bouquet forms. Watercolour painters live with each species. */
import type { BloomColour } from './colour'
import { anemoneFace } from './flowers/anemone'
import { berriesHead } from './flowers/berries'
import { breathCluster } from './flowers/breath'
import { budsHead } from './flowers/buds'
import { cosmosFace } from './flowers/cosmos'
import { daisyFace } from './flowers/daisy'
import { eucalyptusSprig } from './flowers/eucalyptus'
import { fernSprig } from './flowers/fern'
import { forgetmeHead } from './flowers/forgetme'
import { larkspurSpike } from './flowers/larkspur'
import { leafSprig } from './flowers/leaves'
import { peonyFace } from './peony'
import { ranunculusFace } from './flowers/ranunculus'
import { sprayWisp } from './flowers/sprays'
import { tinyHead } from './flowers/tiny'
import { tulipFace } from './flowers/tulip'
import { veronicaSpike } from './flowers/veronica'
import { willowSprig } from './flowers/willow'
import { yarrowCluster } from './flowers/yarrow'
import { clampUp } from './geometry'
import type { Rng } from './rng'
import type { Point } from './types'

type HeadFn = (R: number, colour: BloomColour, rng: Rng) => string

const HEADS: Record<string, HeadFn> = {
  peony: peonyFace,
  ranunculus: ranunculusFace,
  anemone: anemoneFace,
  cosmos: cosmosFace,
  daisy: daisyFace,
  tulip: tulipFace,
}

const TOPDOWN: Set<string> = new Set(['peony', 'ranunculus', 'anemone', 'cosmos', 'daisy'])

function spike(
  b0: Point,
  c0: Point,
  end: Point,
  sz: number,
  col: BloomColour,
  rng: Rng,
  kind: string,
): string {
  return kind === 'veronica'
    ? veronicaSpike(b0, c0, end, sz, col, rng)
    : larkspurSpike(b0, c0, end, sz, col, rng)
}

function filler(
  x: number,
  y: number,
  R: number,
  col: BloomColour | null,
  rng: Rng,
  kind: string,
  dir: number,
): string {
  if (kind === 'yarrow') return yarrowCluster(x, y, R, col?.hex ?? null, rng)
  return breathCluster(x, y, R, rng, dir, col?.hex ?? null)
}

function accentHead(R: number, colour: BloomColour, rng: Rng, kind: string): string {
  if (kind === 'berries') return berriesHead(R, colour, rng)
  if (kind === 'buds') return budsHead(R, colour, rng)
  return forgetmeHead(R, colour, rng)
}

function wisp(
  b0: Point,
  c0: Point,
  end: Point,
  R: number,
  col: BloomColour | null,
  rng: Rng,
): string {
  return sprayWisp(b0, c0, end, R, col, rng)
}

function greenery(
  b0: Point,
  c0: Point,
  end: Point,
  rng: Rng,
  kind: string,
  clamp: (angle: number) => number = clampUp,
): string {
  if (kind === 'fern') return fernSprig(b0, c0, end, rng, clamp)
  if (kind === 'eucalyptus') return eucalyptusSprig(b0, c0, end, rng)
  return willowSprig(b0, c0, end, rng, clamp)
}

export { HEADS, TOPDOWN, spike, filler, accentHead, wisp, greenery, leafSprig, tinyHead }
export type { HeadFn }
