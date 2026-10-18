/** Tiny blooms: a tight cluster of minute flowers with green eyes, smaller than a spray. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { disc, group, paintWash, ring, stem } from '../wash'

const PATHS: Record<string, string> = {
  p: 'M0 1C4 0 5-5 2-9C0-11-2-11-2-9C-5-5-4 0 0 1Z',
}

function mini(colour: string, rng: Rng): string {
  return paintWash(
    [
      {
        rows: ring(5, 'p', 1, 0.22, 0.84, { y: -0.6, rot: rng.range(0, 70) }),
        after: disc(1.8, mix(G.fern, colour, 0.35), 0.85),
      },
    ],
    PATHS,
    colour,
    rng,
    6,
  )
}

export function tinyHead(R: number, colour: BloomColour, rng: Rng): string {
  const n = rng.int(6, 9)
  let marks = ''
  for (let i = 0; i < n; i++) {
    const a = rng.range(-Math.PI, 0)
    const rr = Math.sqrt(rng.r()) * R * 0.85
    const x = Math.cos(a) * rr
    const y = Math.sin(a) * rr * 0.72
    marks += stem(`M0 ${f2(R * 0.15)}L${f2(x)} ${f2(y)}`, 0.4)
    marks += group(`translate(${f2(x)} ${f2(y)}) scale(${f2(R * 0.03)})`, mini(colour.hex, rng))
  }
  return marks
}

export function tinyBloom(colour: BloomColour, rng: Rng): string {
  return tinyHead(48, colour, rng)
}

export function tinyOnStem(colour: BloomColour, rng: Rng): string {
  return stem('M150 328C156 250 144 190 150 150', 1.2) + group('translate(150 148)', tinyHead(52, colour, rng))
}

export function tinySide(colour: BloomColour, rng: Rng): string {
  return (
    stem('M140 308C144 240 136 190 140 160', 1.2) +
    group('translate(140 156) scale(1 0.42)', tinyHead(64, colour, rng))
  )
}
