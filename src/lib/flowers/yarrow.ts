/** Yarrow: a flat plate of tiny composite buttons on a candelabra of stems. */
import type { Rng } from '../rng'
import { f2 } from '../geometry'
import { disc, group, paintWash, ring, stem } from '../wash'

const PATHS: Record<string, string> = {
  p: 'M0 1C3 0 4-4 2-7C0-9-1-9-2-7C-4-4-3 0 0 1Z',
}

function button(colour: string, rng: Rng): string {
  return paintWash(
    [
      {
        rows: ring(5, 'p', 1, 0.18, 0.82, { rot: rng.range(0, 60) }),
        after: disc(1.7, '#E8B23C', 0.9),
      },
    ],
    PATHS,
    colour,
    rng,
    5,
  )
}

export function yarrowCluster(x: number, y: number, R: number, colour: string | null, rng: Rng): string {
  const ink = colour ?? '#F4F1EC'
  let marks = ''
  const top = y - R * 0.22
  for (let i = 0; i < 7; i++) {
    const a = ((-158 + i * 21 + rng.range(-4, 4)) * Math.PI) / 180
    const ex = x + Math.cos(a) * R * 0.5
    const ey = top + Math.sin(a) * R * 0.16
    marks += stem(`M${f2(x)} ${f2(y + R * 0.12)}L${f2(ex)} ${f2(ey)}`, 0.45)
  }
  for (let i = 0; i < 26; i++) {
    const a = rng.range(Math.PI, Math.PI * 2)
    const rr = Math.sqrt(rng.r()) * R * 0.9
    const bx = x + Math.cos(a) * rr
    const by = top + Math.sin(a) * rr * 0.4
    marks += group(`translate(${f2(bx)} ${f2(by)}) scale(${f2(R * 0.011)})`, button(ink, rng))
  }
  return marks
}

export function yarrowBloom(colour: string | null, rng: Rng): string {
  return yarrowCluster(0, 8, 70, colour, rng)
}

export function yarrowOnStem(colour: string | null, rng: Rng): string {
  return stem('M150 328C154 250 146 200 150 156', 1.6) + yarrowCluster(150, 156, 86, colour, rng)
}

export function yarrowSide(colour: string | null, rng: Rng): string {
  const ink = colour ?? '#F4F1EC'
  let marks = ''
  for (let i = 0; i < 6; i++) {
    const x = 78 + i * 26
    marks += stem(`M150 300Q${f2(x)} 210 ${f2(x)} 132`, 0.7)
  }
  for (let i = 0; i < 20; i++) {
    const x = 52 + i * 9 + rng.range(-2, 2)
    marks += group(`translate(${f2(x)} ${f2(122 + rng.range(-4, 4))}) scale(0.5)`, button(ink, rng))
  }
  return marks
}
