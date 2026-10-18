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

const GARLAND_SIZE = {
  wreath: { min: 240, max: 640, width: 376, height: 376 },
  rectangle: { min: 200, max: 800, width: 520, height: 292 },
} as const

const CORNER_RATIO = 100 / 292

function clampDim(n: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function ellipseLength(a: number, b: number): number {
  if (a === b) return a * 360 * D2R
  const steps = 512
  let sum = 0
  for (let i = 0; i < steps; i++) {
    const th = (-2 * Math.PI * (i + 0.5)) / steps
    sum += Math.hypot(a * Math.cos(th), b * Math.sin(th))
  }
  return (sum * 2 * Math.PI) / steps
}

function ellipseOutward(th: number, a: number, b: number): number {
  return Math.atan2(-a * Math.cos(th), b * Math.sin(th)) / D2R
}

function wreathShape(width: number, height: number): GarlandShape {
  const a = width / 2
  const b = height / 2
  const cx = B.x
  const cy = B.y - 292
  return {
    kind: 'garland',
    label: 'Wreath',
    closed: true,
    length: ellipseLength(a, b),
    at(u, lateral) {
      return along(
        true,
        (t) => {
          const th = -360 * wrap(t) * D2R
          const p = { x: cx + a * Math.sin(th), y: cy - b * Math.cos(th) }
          return { p, outward: ellipseOutward(th, a, b) }
        },
        u,
        lateral,
      )
    },
  }
}

function cornerRadius(width: number, height: number): number {
  if (width === 520 && height === 292) return 100
  return Math.min(width, height) * CORNER_RATIO
}

function rectangleShape(width: number, height: number): GarlandShape {
  const rect = roundedRect(B.x, B.y - 248, width, height, cornerRadius(width, height))
  return {
    kind: 'garland',
    label: 'Rectangle',
    closed: true,
    length: rect.length,
    at: (u, lateral) => along(true, rect.sample, u, lateral),
  }
}

function garlandShape(id: string, width: number, height: number): GarlandShape | undefined {
  if (id !== 'wreath' && id !== 'rectangle') return undefined
  const limits = GARLAND_SIZE[id]
  const w = clampDim(width, limits.min, limits.max, limits.width)
  const h = clampDim(height, limits.min, limits.max, limits.height)
  return id === 'wreath' ? wreathShape(w, h) : rectangleShape(w, h)
}

const GARLANDS: Record<string, GarlandShape> = {
  wreath: wreathShape(GARLAND_SIZE.wreath.width, GARLAND_SIZE.wreath.height),
  rectangle: rectangleShape(GARLAND_SIZE.rectangle.width, GARLAND_SIZE.rectangle.height),
}

export { GARLANDS, GARLAND_SIZE, garlandShape }
