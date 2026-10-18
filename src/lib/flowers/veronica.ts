/** Veronica: a narrow spike of two-lipped florets, paler toward the tip. */
import type { BloomColour } from '../colour'
import { mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { along, blob, group, qStem, stem } from '../wash'

function floret(x: number, y: number, rot: number, z: number, fill: string): string {
  return group(
    `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)})`,
    blob(0, -z * 0.34, z * 0.62, z * 0.42, fill, 0.8) +
      blob(0, z * 0.24, z * 0.46, z * 0.32, mix(fill, '#FFFFFF', 0.3), 0.88),
  )
}

export function veronicaSpike(
  b0: Point,
  c0: Point,
  end: Point,
  sz: number,
  colour: BloomColour,
  rng: Rng,
): string {
  return along(b0, c0, end, 30, 0.48, 1, (x, y, angle, u) => {
    const z = sz * (1 - 0.65 * u) * 0.36
    const pr = ((angle + 90) * Math.PI) / 180
    const o = rng.range(-1, 1) * z * 1.15
    const fill = mix(colour.hex, '#FFFFFF', u * 0.4 + rng.range(0, 0.08))
    return floret(x + Math.cos(pr) * o, y + Math.sin(pr) * o, angle + rng.range(-16, 16), z, fill)
  })
}

export function veronicaBloom(colour: BloomColour, rng: Rng): string {
  let marks = stem('M0 78L2 -78', 1.7)
  for (let i = 0; i < 12; i++) {
    const u = i / 11
    const y = -68 + u * 136
    const side = i % 2 ? 1 : -1
    const fill = mix(colour.hex, '#FFFFFF', (1 - u) * 0.32 + rng.range(0, 0.05))
    marks += floret(side * (8 + rng.range(0, 3)), y, side * 32 + rng.range(-6, 6), 11 + u * 6, fill)
  }
  return marks
}

const PLATE: { b0: Point; c0: Point; end: Point } = {
  b0: { x: 150, y: 318 },
  c0: { x: 164, y: 160 },
  end: { x: 142, y: 26 },
}

export function veronicaOnStem(colour: BloomColour, rng: Rng): string {
  return qStem(PLATE.b0, PLATE.c0, PLATE.end, 1.8) + veronicaSpike(PLATE.b0, PLATE.c0, PLATE.end, 44, colour, rng)
}

export function veronicaSide(colour: BloomColour, rng: Rng): string {
  let marks = stem('M116 32C122 150 108 240 118 318', 1.9)
  for (let i = 0; i < 24; i++) {
    const u = i / 23
    const fill = mix(colour.hex, '#FFFFFF', (1 - u) * 0.38 + rng.range(0, 0.05))
    marks += floret(128 + rng.range(0, 5), 44 + u * 250, 72 + rng.range(-7, 7), 5.5 + u * 7, fill)
  }
  return marks
}
