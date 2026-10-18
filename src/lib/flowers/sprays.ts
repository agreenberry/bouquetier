/** Flower sprays: open five-petal blooms on arching side branches. */
import type { BloomColour } from '../colour'
import { mix } from '../colour'
import { clampUp, f2, qpt, qtan } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { disc, group, paintWash, qStem, ring, stem } from '../wash'

const PATHS: Record<string, string> = {
  p: 'M0 2C6-1 8-10 3-16C0-19-2-18-3-13C-7-17-10-8-5-1C-3 2 0 3 0 2Z',
}

function flower(colour: string, rng: Rng): string {
  const centre = mix(colour, '#F4D57E', 0.45)
  return paintWash(
    [
      {
        rows: ring(5, 'p', 1, 0.1, 0.82, { y: -1, rot: rng.range(0, 50), heart: 0.14 }),
        after: disc(2.5, centre, 0.92),
      },
    ],
    PATHS,
    colour,
    rng,
    5,
  )
}

export function sprayWisp(
  b0: Point,
  c0: Point,
  end: Point,
  R: number,
  colour: BloomColour | null,
  rng: Rng,
): string {
  const ink = colour?.hex ?? '#F7F4EF'
  const n = rng.int(4, 6)
  let marks = ''
  for (let i = 0; i < n; i++) {
    const t = 0.52 + (0.42 * i) / Math.max(1, n - 1)
    const p = qpt(b0, c0, end, t)
    const a = qtan(b0, c0, end, t)
    const side = i % 2 ? 1 : -1
    const ang = ((clampUp(a + 90 + side * rng.range(32, 62)) - 90) * Math.PI) / 180
    const reach = R * rng.range(0.6, 1.15)
    const ex = p.x + Math.cos(ang) * reach
    const ey = p.y + Math.sin(ang) * reach
    marks += stem(`M${f2(p.x)} ${f2(p.y)}L${f2(ex)} ${f2(ey)}`, 0.55)
    marks += group(`translate(${f2(ex)} ${f2(ey)}) scale(${f2(R * 0.018)})`, flower(ink, rng))
  }
  marks += group(`translate(${f2(end.x)} ${f2(end.y)}) scale(${f2(R * 0.02)})`, flower(ink, rng))
  return marks
}

const SHORT: { b0: Point; c0: Point; end: Point } = {
  b0: { x: 0, y: 56 },
  c0: { x: 10, y: 4 },
  end: { x: -4, y: -62 },
}

const LONG: { b0: Point; c0: Point; end: Point } = {
  b0: { x: 120, y: 312 },
  c0: { x: 168, y: 170 },
  end: { x: 132, y: 36 },
}

export function spraysBloom(colour: BloomColour | null, rng: Rng): string {
  return sprayWisp(SHORT.b0, SHORT.c0, SHORT.end, 30, colour, rng)
}

export function spraysOnStem(colour: BloomColour | null, rng: Rng): string {
  return qStem(LONG.b0, LONG.c0, LONG.end, 1.3) + sprayWisp(LONG.b0, LONG.c0, LONG.end, 36, colour, rng)
}

export function spraysSide(colour: BloomColour | null, rng: Rng): string {
  const ink = colour?.hex ?? '#F7F4EF'
  let marks = stem('M48 300C78 230 96 160 130 78', 1.35)
  for (let i = 0; i < 6; i++) {
    const y = 262 - i * 32
    const x = 72 + i * 12
    const ex = x + 62 + rng.range(-6, 10)
    const ey = y + rng.range(-8, 8)
    marks += stem(`M${f2(x)} ${f2(y)}L${f2(ex)} ${f2(ey)}`, 0.6)
    marks += group(`translate(${f2(ex)} ${f2(ey)}) scale(0.62)`, flower(ink, rng))
  }
  return marks
}
