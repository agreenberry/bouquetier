/** Baby's breath: hair stems and a cloud of minute five-petal flowers. */
import type { Rng } from '../rng'
import { mix } from '../colour'
import { f2 } from '../geometry'
import { disc, group, paintWash, ring, stem } from '../wash'

const PATHS: Record<string, string> = {
  p: 'M0 2C4-1 5-6 2-10C0-12-1-12-2-10C-5-6-4-1 0 2Z',
}

const PETAL = '#F7F5F2'

function blossom(x: number, y: number, sc: number, ink: string, rng: Rng): string {
  return group(
    `translate(${f2(x)} ${f2(y)}) scale(${f2(sc)})`,
    paintWash(
      [
        {
          rows: ring(5, 'p', 1, 0.2, 0.84, { y: -1, rot: rng.range(0, 70) }),
          after: disc(2.1, '#C5D0B4', 0.7),
        },
      ],
      PATHS,
      ink,
      rng,
      7,
    ),
  )
}

export function breathCluster(
  x: number,
  y: number,
  R: number,
  rng: Rng,
  dir: number,
  colour: string | null = null,
): string {
  const ink = colour ? mix(colour, '#FFFFFF', 0.4) : PETAL
  let marks = ''
  const branches = rng.int(4, 6)
  for (let b = 0; b < branches; b++) {
    const a = ((dir - 90 + rng.range(-46, 46)) * Math.PI) / 180
    const reach = R * rng.range(0.48, 0.95)
    const ex = x + Math.cos(a) * reach
    const ey = y + Math.sin(a) * reach
    marks += stem(`M${f2(x)} ${f2(y)}L${f2(ex)} ${f2(ey)}`, 0.55)
    const twigs = rng.int(3, 4)
    for (let k = 0; k < twigs; k++) {
      const a2 = a + rng.range(-0.7, 0.7)
      const twig = R * rng.range(0.16, 0.38)
      const tx = ex + Math.cos(a2) * twig
      const ty = ey + Math.sin(a2) * twig
      marks += stem(`M${f2(ex)} ${f2(ey)}L${f2(tx)} ${f2(ty)}`, 0.4)
      marks += blossom(tx, ty, R * 0.008, ink, rng)
    }
  }
  return marks
}

export function breathBloom(rng: Rng, colour: string | null = null): string {
  return breathCluster(0, 36, 92, rng, 0, colour)
}

export function breathOnStem(rng: Rng, colour: string | null = null): string {
  return stem('M150 328L148 176', 1.25) + group('translate(148 176)', breathCluster(0, 0, 96, rng, 0, colour))
}

export function breathSide(rng: Rng, colour: string | null = null): string {
  return (
    stem('M140 308L140 196', 1.25) +
    group('translate(140 188) scale(1 0.4)', breathCluster(0, 0, 110, rng, 0, colour))
  )
}
