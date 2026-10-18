/** Berries: a short truss of round washed fruit with a small calyx. */
import type { BloomColour } from '../colour'
import { G, INK, mix } from '../colour'
import { f2 } from '../geometry'
import type { Rng } from '../rng'
import { blob, group, SILHOUETTE, spot, stem, washed } from '../wash'

function berry(x: number, y: number, r: number, colour: string): string {
  const deep = mix(colour, INK, 0.38)
  const light = mix(colour, '#FFFFFF', 0.5)
  return (
    blob(x, y, r, r * 0.94, colour, 0.9) +
    spot(x + r * 0.28, y + r * 0.3, r * 0.42, deep, 0.32) +
    spot(x - r * 0.26, y - r * 0.28, r * 0.26, light, 0.75) +
    group(`translate(${f2(x)} ${f2(y - r * 0.82)}) scale(${f2(r / 16)})`, washed(SILHOUETTE.sepal, G.fern, 0.82))
  )
}

export function berriesHead(R: number, colour: BloomColour, rng: Rng): string {
  const n = rng.int(4, 6)
  let marks = ''
  for (let i = 0; i < n; i++) {
    const a = ((-155 + (i * 140) / Math.max(1, n - 1) + rng.range(-6, 6)) * Math.PI) / 180
    const dist = R * rng.range(0.55, 0.85)
    const x = Math.cos(a) * dist
    const y = Math.sin(a) * dist
    const r = R * rng.range(0.26, 0.36)
    marks += stem(`M0 ${f2(R * 0.4)}L${f2(x)} ${f2(y)}`, 0.6)
    marks += berry(x, y, r, colour.hex)
  }
  return marks
}

export function berriesBloom(colour: BloomColour, rng: Rng): string {
  return berriesHead(40, colour, rng)
}

export function berriesOnStem(colour: BloomColour, rng: Rng): string {
  return (
    group('translate(176 230) rotate(24) scale(0.7)', washed(SILHOUETTE.lance, mix(G.sage, G.fern, 0.2), 0.88)) +
    stem('M150 328C154 250 146 190 150 132', 1.6) +
    group('translate(150 120)', berriesHead(46, colour, rng))
  )
}

export function berriesSide(colour: BloomColour, rng: Rng): string {
  let marks = stem('M150 308L150 168', 1.6)
  const n = 5
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const x = 108 + u * 84 + rng.range(-4, 4)
    const y = 150 + Math.sin(u * Math.PI) * -18 + rng.range(-3, 3)
    const r = 14 + (i % 2) * 4
    marks += stem(`M150 176L${f2(x)} ${f2(y)}`, 0.6)
    marks += berry(x, y, r, mix(colour.hex, '#FFFFFF', u * 0.12))
  }
  return marks
}
