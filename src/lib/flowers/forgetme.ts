/** Forget-me-nots: five rounded petals, a yellow eye, and one flower turned sideways. */
import type { BloomColour } from '../colour'
import { mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { blob, disc, group, paintWash, ring, spot, stem } from '../wash'

const PATHS: Record<string, string> = {
  p: 'M0 2C7-1 9-8 4-14C1-17-2-16-3-11C-7-15-10-8-5-1C-3 2-1 3 0 2Z',
}

function face(colour: string, rng: Rng): string {
  return paintWash(
    [
      {
        rows: ring(5, 'p', 1, 0.04, 0.86, { y: -1, rot: rng.range(0, 36) }),
        after: disc(4.2, mix(colour, '#FFFFFF', 0.62), 0.92) + disc(2.2, '#F4D57E', 0.96),
      },
    ],
    PATHS,
    colour,
    rng,
    4,
  )
}

function bell(colour: string): string {
  return blob(0, 0, 8, 4.6, colour, 0.86) + spot(6.2, -0.6, 1.7, '#F4D57E', 0.96)
}

export function forgetmeHead(R: number, colour: BloomColour, rng: Rng): string {
  const spots: [number, number, number, boolean][] = [
    [-0.5, -0.05, 0.9, false],
    [0.2, -0.5, 1, false],
    [0.58, 0.12, 0.72, false],
    [-0.12, 0.42, 0.5, true],
  ]
  let marks = ''
  for (const [nx, ny, sc, profile] of spots) {
    const x = nx * R
    const y = ny * R
    marks += stem(`M0 ${f2(R * 0.5)}Q${f2(x * 0.45)} ${f2(y * 0.2)} ${f2(x)} ${f2(y)}`, 0.5)
    marks += profile
      ? group(`translate(${f2(x)} ${f2(y)}) rotate(-78) scale(${f2(R * 0.03)})`, bell(colour.hex))
      : group(`translate(${f2(x)} ${f2(y)}) scale(${f2(R * 0.032 * sc)})`, face(colour.hex, rng))
  }
  return marks
}

export function forgetmeBloom(colour: BloomColour, rng: Rng): string {
  return forgetmeHead(52, colour, rng)
}

export function forgetmeOnStem(colour: BloomColour, rng: Rng): string {
  return (
    stem('M150 328C158 240 140 180 150 132', 1.35) +
    group('translate(150 118)', forgetmeHead(58, colour, rng))
  )
}

export function forgetmeSide(colour: BloomColour, rng: Rng): string {
  let marks = stem('M70 300C110 230 130 160 168 70', 1.3)
  for (let i = 0; i < 6; i++) {
    const u = i / 5
    const x = 96 + u * 78
    const y = 250 - u * 150
    marks += stem(`M${f2(x - 16)} ${f2(y + 18)}L${f2(x)} ${f2(y)}`, 0.5)
    marks +=
      i % 2
        ? group(`translate(${f2(x)} ${f2(y)}) rotate(${f2(-70 + rng.range(-8, 8))}) scale(0.7)`, bell(colour.hex))
        : group(`translate(${f2(x)} ${f2(y)}) scale(0.55)`, face(colour.hex, rng))
  }
  return marks
}
