/** Silver-dollar eucalyptus: round dusty-teal leaves on thin tan stems. */
import type { BloomColour } from '../colour'
import { mix } from '../colour'
import { f2, qpt, qtan } from '../geometry'
import type { Rng } from '../rng'
import type { Point } from '../types'
import { group, paintWash, type WashLayer, type WashRow } from '../wash'

const LEAF = '#567868'
const TWIG = '#C4A36A'
const NATIVE = 78

const PATHS = {
  coin: 'M0 4C15 8 33-6 29-24C26-42 12-55-3-50C-16-57-35-36-30-16C-27 2-14 0 0 4Z',
  oval: 'M0 5C12 9 24-8 19-32C16-54 5-70-4-64C-14-72-30-48-24-26C-27-4-12 1 0 5Z',
  slim: 'M0 4C7 6 14-6 11-28C9-48 3-60-3-54C-8-60-15-42-12-22C-15-2-7 1 0 4Z',
} as const

type Key = keyof typeof PATHS
type Stem = [Point, Point, Point]
/** t, side, splay, sx, sy, path, mix toward white, opacity, pale-heart opacity. */
type Sit = [number, number, number, number, number, Key, number, number, number]
type Leaf = [number, number, number, number, number, Key, number, number, number]

const faceL: Stem = [{ x: 4, y: 108 }, { x: -34, y: 28 }, { x: -58, y: -86 }]
const faceC: Stem = [{ x: 10, y: 118 }, { x: 6, y: 8 }, { x: -8, y: -104 }]
const faceR: Stem = [{ x: 2, y: 96 }, { x: 46, y: 20 }, { x: 72, y: -78 }]

const longL: Stem = [{ x: 146, y: 328 }, { x: 108, y: 198 }, { x: 64, y: 68 }]
const longC: Stem = [{ x: 158, y: 328 }, { x: 150, y: 168 }, { x: 132, y: 34 }]
const longR: Stem = [{ x: 152, y: 306 }, { x: 196, y: 188 }, { x: 208, y: 76 }]
const sideA: Stem = [{ x: 148, y: 316 }, { x: 116, y: 186 }, { x: 134, y: 40 }]
const sideB: Stem = [{ x: 156, y: 240 }, { x: 178, y: 150 }, { x: 162, y: 72 }]

const FACE: Sit[][] = [
  [
    [0.92, -1, 58, 0.42, 0.36, 'slim', 0.42, 0.9, 0.4],
    [0.68, 1, 84, 0.7, 0.62, 'coin', 0.22, 0.94, 0.7],
    [0.44, -1, 40, 0.96, 0.88, 'coin', 0.1, 0.96, 0.75],
    [0.22, 1, 108, 0.5, 0.4, 'oval', 0.28, 0.9, 0],
  ],
  [
    [0.9, 1, 46, 0.36, 0.4, 'coin', 0.48, 0.88, 0.35],
    [0.64, -1, 72, 1.08, 0.92, 'oval', 0.08, 0.97, 0.8],
    [0.4, 1, 30, 0.78, 0.66, 'coin', 0.18, 0.94, 0.55],
    [0.2, -1, 96, 0.58, 0.44, 'slim', 0.3, 0.9, 0.4],
  ],
  [
    [0.84, 1, 66, 0.4, 0.34, 'slim', 0.36, 0.88, 0],
    [0.56, -1, 50, 0.74, 0.8, 'coin', 0.14, 0.95, 0.65],
    [0.3, 1, 112, 0.52, 0.46, 'oval', 0.26, 0.9, 0.45],
  ],
]

const LONG: Sit[][] = [
  [
    [0.94, -1, 52, 0.34, 0.3, 'slim', 0.46, 0.9, 0],
    [0.74, 1, 78, 0.58, 0.5, 'coin', 0.2, 0.94, 0.6],
    [0.52, -1, 36, 0.82, 0.74, 'oval', 0.1, 0.96, 0.7],
    [0.3, -1, 100, 0.5, 0.4, 'coin', 0.28, 0.9, 0.4],
  ],
  [
    [0.96, 1, 42, 0.38, 0.36, 'coin', 0.34, 0.9, 0.3],
    [0.78, -1, 66, 0.62, 0.58, 'oval', 0.12, 0.95, 0.55],
    [0.64, 1, 86, 0.74, 0.7, 'coin', 0.2, 0.94, 0.4],
    [0.52, -1, 32, 1.16, 1.08, 'coin', 0.02, 0.97, 0.7],
    [0.45, 1, 58, 1.04, 0.96, 'oval', 0.16, 0.96, 0.6],
    [0.34, -1, 104, 0.7, 0.62, 'slim', 0.08, 0.94, 0.35],
    [0.24, 1, 48, 0.86, 0.8, 'coin', 0.26, 0.95, 0.5],
  ],
  [
    [0.92, 1, 64, 0.32, 0.28, 'slim', 0.44, 0.88, 0],
    [0.68, -1, 86, 0.62, 0.54, 'coin', 0.18, 0.94, 0.6],
    [0.46, 1, 40, 0.7, 0.76, 'oval', 0.14, 0.95, 0.55],
    [0.24, 1, 124, 0.46, 0.36, 'coin', 0.3, 0.9, 0.4],
  ],
]

const SIDE: Sit[][] = [
  [
    [0.94, 1, 58, 0.36, 0.18, 'slim', 0.4, 0.9, 0],
    [0.8, -1, 44, 0.58, 0.24, 'coin', 0.16, 0.94, 0.45],
    [0.66, 1, 70, 0.5, 0.22, 'oval', 0.28, 0.92, 0],
    [0.5, -1, 36, 0.66, 0.28, 'coin', 0.1, 0.95, 0.5],
    [0.34, 1, 52, 0.48, 0.2, 'slim', 0.34, 0.9, 0],
  ],
  [
    [0.76, -1, 108, 0.78, 0.74, 'coin', 0.12, 0.95, 0.65],
    [0.58, 1, 100, 0.7, 0.68, 'oval', 0.06, 0.96, 0.6],
    [0.4, -1, 112, 0.52, 0.56, 'slim', 0.24, 0.92, 0],
  ],
  [
    [0.7, 1, 14, 1.08, 0.4, 'coin', 0.04, 0.97, 0.72],
    [0.56, -1, 18, 0.96, 0.36, 'oval', 0.18, 0.96, 0.62],
    [0.42, 1, 22, 0.84, 0.32, 'coin', 0.14, 0.95, 0.5],
    [0.26, -1, 30, 0.7, 0.28, 'slim', 0.26, 0.93, 0.4],
    [0.14, 1, 40, 0.46, 0.22, 'coin', 0.36, 0.9, 0],
  ],
]

function stem(path: string, width = 1.15): string {
  return `<path class="stem" d="${path}" fill="none" stroke="${TWIG}" stroke-width="${width}" stroke-linecap="round"/>`
}

function cane(curve: Stem, width: number): string {
  const [b0, c0, end] = curve
  return stem(`M${f2(b0.x)} ${f2(b0.y)}Q${f2(c0.x)} ${f2(c0.y)} ${f2(end.x)} ${f2(end.y)}`, width)
}

function grown(curve: Stem, sits: Sit[]): Leaf[] {
  const [b0, c0, end] = curve
  return sits.map(([t, side, splay, sx, sy, key, lift, opacity, pale]) => {
    const p = qpt(b0, c0, end, t)
    const a = qtan(b0, c0, end, t)
    const dir = ((a + side * splay) * Math.PI) / 180
    const back = 11 * Math.min(Math.abs(sx), Math.abs(sy))
    return [p.x - Math.cos(dir) * back, p.y - Math.sin(dir) * back, a + 90 + side * splay, sx, sy, key, lift, opacity, pale]
  })
}

function layers(leaves: Leaf[]): WashLayer[] {
  return leaves.map(([x, y, rot, sx, sy, key, lift, opacity, pale]) => {
    const rows: WashRow[] = [[0, 0, 0, 1, 1, key, Math.min(0.34, lift), Math.min(0.97, opacity), 0]]
    if (pale) rows.push([0, 0.4, -9, 0.7, 0.6, key, 0.58, pale * 0.32, 0])
    return {
      at: `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)}) scale(${f2(sx)} ${f2(sy)})`,
      rows,
    }
  })
}

function spray(curves: Stem[], widths: number[], sits: Sit[][], colour: string, rng: Rng): string {
  const canes = curves.map((curve, i) => cane(curve, widths[i])).join('')
  const leaves = sits.flatMap((row, i) => grown(curves[i], row))
  return canes + paintWash(layers(leaves), PATHS, colour, rng, 0)
}

function pigment(colour: BloomColour): string {
  if (colour.id === 'white') return LEAF
  return mix(LEAF, colour.hex, 0.32)
}

function fork(parent: Stem, t: number, c0: Point, end: Point): Stem {
  return [qpt(parent[0], parent[1], parent[2], t), c0, end]
}

const longForkL = fork(longL, 0.58, { x: 48, y: 156 }, { x: 14, y: 142 })
const longForkR = fork(longR, 0.5, { x: 228, y: 150 }, { x: 246, y: 128 })

export function eucalyptusFace(R: number, colour: BloomColour, rng: Rng): string {
  const ink = pigment(colour)
  return group(
    `translate(0 -6) scale(${f2(R / NATIVE)})`,
    spray([faceL, faceR, faceC], [1.05, 1, 1.25], [FACE[0], FACE[2], FACE[1]], ink, rng),
  )
}

export function eucalyptusOnStem(colour: BloomColour, rng: Rng): string {
  const ink = pigment(colour)
  const curves = [longL, longR, longForkL, longForkR, longC]
  const widths = [1.1, 1.05, 0.85, 0.8, 1.3]
  const sits: Sit[][] = [
    LONG[0],
    LONG[2],
    [
      [0.45, -1, 80, 0.48, 0.44, 'coin', 0.22, 0.92, 0.4],
      [0.85, 1, 64, 0.34, 0.32, 'slim', 0.36, 0.9, 0],
    ],
    [
      [0.4, 1, 92, 0.46, 0.42, 'oval', 0.18, 0.92, 0.5],
      [0.82, -1, 50, 0.32, 0.3, 'coin', 0.3, 0.9, 0],
    ],
    LONG[1],
  ]
  return spray(curves, widths, sits, ink, rng)
}

export function eucalyptusSide(colour: BloomColour, rng: Rng): string {
  const ink = pigment(colour)
  const leaves = [...grown(sideA, SIDE[0]), ...grown(sideB, SIDE[1]), ...grown(sideA, SIDE[2])]
  return cane(sideA, 1.15) + cane(sideB, 0.9) + paintWash(layers(leaves), PATHS, ink, rng, 0)
}

const KEYS: Key[] = ['coin', 'coin', 'oval', 'slim']

export function eucalyptusSprig(b0: Point, c0: Point, end: Point, rng: Rng): string {
  const n = rng.int(7, 9)
  const sits: Sit[] = []
  let side = rng.chance(0.5) ? 1 : -1
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    if (rng.chance(0.72)) side = -side
    const s = (0.3 - 0.13 * u) * rng.range(0.86, 1.14)
    sits.push([
      0.22 + 0.74 * u,
      side,
      rng.range(46, 118),
      s,
      s * rng.range(0.82, 1.12),
      rng.pick(KEYS),
      rng.range(0.16, 0.58),
      rng.range(0.76, 0.9),
      rng.chance(0.7) ? rng.range(0.45, 0.75) : 0,
    ])
  }
  return spray([[b0, c0, end]], [1.05], [sits], LEAF, rng)
}
