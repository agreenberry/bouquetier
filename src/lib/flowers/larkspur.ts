/** Larkspur: a spurred floret, then the spire it climbs. */
import type { BloomColour } from '../colour'
import { G, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { along, group, paintWash, qStem, SILHOUETTE, stem, washed, type WashRow } from '../wash'

const PATHS: Record<string, string> = {
  spur: 'M4 2C-4 8-22 16-32 10C-40 6-36 0-26-2C-16-4 0-2 4 2Z',
  hood: 'M0 2C14-4 18-22 6-34C0-40-8-36-8-26C-16-32-20-16-10-4C-6 2-2 4 0 2Z',
  wing: 'M0 2C12 0 16-12 8-22C4-28-2-26-4-18C-10-22-14-10-6 0C-2 4 0 4 0 2Z',
  lip: 'M0 2C10 6 16 18 4 26C0 30-6 26-8 18C-14 22-16 10-8 2C-4-1-1 1 0 2Z',
}

function floret(colour: string, rng: Rng): string {
  const rows: WashRow[] = [
    [200, -4, 6, 1.05, 0.9, 'spur', 0.15, 0.72, 0],
    [-16, 0, -4, 1.05, 1.12, 'hood', 0.32, 0.8, 0.14],
    [48, 3, 0, 0.92, 0.96, 'wing', 0.22, 0.78, 0],
    [-62, -3, 2, 0.92, 0.96, 'wing', 0.38, 0.76, 0],
    [168, 1, 8, 1, 0.86, 'lip', 0.1, 0.84, 0.16],
  ]
  return paintWash([{ rows }], PATHS, colour, rng, 4)
}

function bud(colour: string): string {
  return washed(SILHOUETTE.sepal, mix(colour, G.fern, 0.4), 0.88)
}

export function larkspurBloom(colour: BloomColour, rng: Rng): string {
  return group('scale(1.65)', floret(colour.hex, rng))
}

export function larkspurSpike(
  b0: Point,
  c0: Point,
  end: Point,
  sz: number,
  colour: BloomColour,
  rng: Rng,
): string {
  const n = rng.int(8, 12)
  return along(b0, c0, end, n, 0.4, 1, (x, y, angle, u, i) => {
    const side = i % 2 ? 1 : -1
    const sc = (sz / 36) * (1 - 0.55 * u)
    const pr = ((angle + 90) * Math.PI) / 180
    const reach = u > 0.84 ? 0.15 : 0.3
    const ox = Math.cos(pr) * side * sz * reach
    const oy = Math.sin(pr) * side * sz * reach
    const ink = mix(colour.hex, '#FFFFFF', u * 0.22)
    if (u > 0.84) {
      return group(
        `translate(${f2(x + ox)} ${f2(y + oy)}) rotate(${f2(angle + 90)}) scale(${f2(sc)})`,
        bud(ink),
      )
    }
    return group(
      `translate(${f2(x + ox)} ${f2(y + oy)}) rotate(${f2(angle + 90 + side * 26)}) scale(${f2(sc)})`,
      floret(ink, rng),
    )
  })
}

const PLATE: { b0: Point; c0: Point; end: Point } = {
  b0: { x: 150, y: 318 },
  c0: { x: 172, y: 168 },
  end: { x: 128, y: 34 },
}

export function larkspurOnStem(colour: BloomColour, rng: Rng): string {
  return qStem(PLATE.b0, PLATE.c0, PLATE.end, 2) + larkspurSpike(PLATE.b0, PLATE.c0, PLATE.end, 38, colour, rng)
}

export function larkspurSide(colour: BloomColour, rng: Rng): string {
  let marks = stem('M140 34C146 150 134 240 142 318', 2)
  const n = 10
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const y = 50 + u * 236
    const sc = 0.3 + u * 0.38
    const ink = mix(colour.hex, '#FFFFFF', (1 - u) * 0.2)
    marks +=
      u < 0.16
        ? group(`translate(140 ${f2(y)}) rotate(8) scale(${f2(sc * 0.8)})`, bud(ink))
        : group(`translate(146 ${f2(y)}) rotate(22) scale(${f2(sc)})`, floret(ink, rng))
  }
  return marks
}
