/* Closed and open curves a garland can follow. Distance is arc length, not angle. */
import { B } from './arrangement'
import { D2R } from './geometry'
import type { GarlandPoint, GarlandShape, Point } from './types'

function wrap(u: number): number {
  return ((u % 1) + 1) % 1
}

function heading(a: Point, b: Point): number {
  return Math.atan2(b.y - a.y, b.x - a.x) / D2R
}

function along(
  closed: boolean,
  sample: (u: number) => { p: Point; outward: number },
  u: number,
  lateral: number,
): GarlandPoint {
  const u0 = closed ? wrap(u) : Math.min(1, Math.max(0, u))
  const ahead = u0 > 0.985 ? u0 - 0.012 : u0 + 0.012
  const u1 = closed ? wrap(ahead) : Math.min(1, Math.max(0, ahead))
  const { p, outward } = sample(u0)
  const q = sample(u1).p
  const steppedBack = !closed && ahead < u0
  const rad = outward * D2R
  return {
    x: p.x + Math.cos(rad) * lateral,
    y: p.y + Math.sin(rad) * lateral,
    tangent: heading(p, q) + (steppedBack ? 180 : 0),
    outward,
  }
}

type Seg = { len: number; at: (u: number) => { p: Point; outward: number } }

function lineSeg(x0: number, y0: number, x1: number, y1: number, outward: number): Seg {
  return {
    len: Math.hypot(x1 - x0, y1 - y0),
    at: (u) => ({
      p: { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u },
      outward,
    }),
  }
}

function arcSeg(cx: number, cy: number, r: number, a0: number, a1: number): Seg {
  return {
    len: r * Math.abs(a1 - a0) * D2R,
    at: (u) => {
      const a = a0 + (a1 - a0) * u
      const rad = a * D2R
      return {
        p: { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r },
        outward: a,
      }
    },
  }
}

function roundedRect(cx: number, cy: number, w: number, h: number, r: number) {
  const left = cx - w / 2
  const right = cx + w / 2
  const top = cy - h / 2
  const bot = cy + h / 2
  const segs = [
    lineSeg(cx, top, right - r, top, -90),
    arcSeg(right - r, top + r, r, -90, 0),
    lineSeg(right, top + r, right, bot - r, 0),
    arcSeg(right - r, bot - r, r, 0, 90),
    lineSeg(right - r, bot, left + r, bot, 90),
    arcSeg(left + r, bot - r, r, 90, 180),
    lineSeg(left, bot - r, left, top + r, 180),
    arcSeg(left + r, top + r, r, 180, 270),
    lineSeg(left + r, top, cx, top, -90),
  ]
  const length = segs.reduce((sum, seg) => sum + seg.len, 0)
  const sample = (t: number): { p: Point; outward: number } => {
    let d = wrap(t) * length
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i]
      if (d > seg.len && i < segs.length - 1) {
        d -= seg.len
        continue
      }
      return seg.at(seg.len === 0 ? 0 : Math.min(1, d / seg.len))
    }
    return segs[0].at(0)
  }
  return { length, sample }
}

const WREATH_R = 188

const wreath: GarlandShape = {
  kind: 'garland',
  label: 'Wreath',
  closed: true,
  length: WREATH_R * 360 * D2R,
  at(u, lateral) {
    const cx = B.x
    const cy = B.y - 292
    return along(
      true,
      (t) => {
        const th = -360 * wrap(t) * D2R
        const p = { x: cx + WREATH_R * Math.sin(th), y: cy - WREATH_R * Math.cos(th) }
        return { p, outward: heading({ x: cx, y: cy }, p) }
      },
      u,
      lateral,
    )
  },
}

const RECT_W = 520
const RECT_H = 292
const RECT_R = 100
const rect = roundedRect(B.x, B.y - 248, RECT_W, RECT_H, RECT_R)

const rectangle: GarlandShape = {
  kind: 'garland',
  label: 'Rectangle',
  closed: true,
  length: rect.length,
  at: (u, lateral) => along(true, rect.sample, u, lateral),
}

const GARLANDS: Record<string, GarlandShape> = { wreath, rectangle }

export { GARLANDS }
