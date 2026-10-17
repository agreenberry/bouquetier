import { INK, mix } from './colour'
import type { Point } from './types'

/* Geometry and SVG path primitives. */
const D2R = Math.PI / 180
const f2 = (n: number): string => String(Math.round(n * 100) / 100)

function d(s: TemplateStringsArray, ...v: number[]): string {
  return s.reduce(
    (a, str, i) => a + str + (i < v.length ? f2(v[i]) : ''),
    '',
  )
}

function qpt(p0: Point, c: Point, p1: Point, t: number): Point {
  const u = 1 - t
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  }
}

function qtan(p0: Point, c: Point, p1: Point, t: number): number {
  const x = 2 * (1 - t) * (c.x - p0.x) + 2 * t * (p1.x - c.x)
  const y = 2 * (1 - t) * (c.y - p0.y) + 2 * t * (p1.y - c.y)
  return Math.atan2(y, x) / D2R
}

const clampUp = (a: number): number => Math.max(-95, Math.min(95, a))

type PetalTip = 'point' | 'notch' | 'round'

function petalD(L: number, w: number, tip: PetalTip): string {
  if (tip === 'point')
    return d`M0 0C${w} ${-L * 0.25} ${w * 0.7} ${-L * 0.8} 0 ${-L}C${-w * 0.7} ${-L * 0.8} ${-w} ${-L * 0.25} 0 0Z`
  if (tip === 'notch')
    return d`M0 0C${w * 0.9} ${-L * 0.2} ${w * 1.05} ${-L * 0.72} ${w * 0.55} ${-L * 0.97}L${w * 0.22} ${-L * 0.86}L0 ${-L}L${-w * 0.22} ${-L * 0.86}L${-w * 0.55} ${-L * 0.97}C${-w * 1.05} ${-L * 0.72} ${-w * 0.9} ${-L * 0.2} 0 0Z`
  return d`M0 0C${w * 0.95} ${-L * 0.12} ${w * 1.12} ${-L * 0.86} 0 ${-L}C${-w * 1.12} ${-L * 0.86} ${-w * 0.95} ${-L * 0.12} 0 0Z`
}

function P(
  dd: string,
  fill: string,
  stroke: string,
  sw: number,
  cls: string,
  tr?: string,
): string {
  return `<path class="${cls}" d="${dd}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${tr ? ` transform="${tr}"` : ''}/>`
}

function CIR(
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string,
  sw: number,
  cls: string,
): string {
  return `<circle class="${cls}" cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
}

function line(fill: string): string {
  return mix(fill, INK, 0.38)
}

export { D2R, f2, d, qpt, qtan, clampUp, petalD, P, CIR, line }
export type { PetalTip }
