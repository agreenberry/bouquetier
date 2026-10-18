/* Constant-width ribbon strips, notches, and soft wash layers. */
import { mix } from './colour'
import { f2 } from './geometry'

const BODY = '#8BA0D2'
const DEEP = '#4E66A3'
const LIGHT = mix(BODY, '#FFFFFF', 0.58)
const SHADOW = mix(BODY, DEEP, 0.7)

type Pt = { x: number; y: number }
type Span = { t0: number; t1: number; opacity?: number }
type Shade = Span & { side: number }
type Sheen = Span & { bias: number }

function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  n: number,
  rot: number,
): Pt[] {
  const co = Math.cos(rot)
  const si = Math.sin(rot)
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const wob = 1 + 0.028 * Math.sin(a * 2 + rot * 3)
    const lx = Math.cos(a) * rx * wob
    const ly = Math.sin(a) * ry * (1 + 0.03 * Math.cos(a * 2))
    pts.push({ x: cx + lx * co - ly * si, y: cy + lx * si + ly * co })
  }
  return pts
}

function cubicPts(a: Pt, b: Pt, c: Pt, d: Pt, n: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    pts.push({
      x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
    })
  }
  return pts
}

function normals(pts: Pt[]): Pt[] {
  return pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len }
  })
}

function outline(pts: Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${f2(p.x)} ${f2(p.y)}`).join('') + 'Z'
}

function sub(pts: Pt[], t0: number, t1: number): Pt[] {
  const n = pts.length - 1
  const i0 = Math.max(0, Math.min(n - 1, Math.round(t0 * n)))
  const i1 = Math.max(i0 + 1, Math.min(n, Math.round(t1 * n)))
  return pts.slice(i0, i1 + 1)
}

function ribbonPath(center: Pt[], half: (t: number) => number, notch = 0, skew = 0): string {
  const ns = normals(center)
  const n = center.length - 1
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const w = half(i / n)
    left.push({ x: center[i].x + ns[i].x * w, y: center[i].y + ns[i].y * w })
    right.push({ x: center[i].x - ns[i].x * w, y: center[i].y - ns[i].y * w })
  }
  const end = center[n]
  const prev = center[Math.max(0, n - 1)]
  const len = Math.hypot(end.x - prev.x, end.y - prev.y) || 1
  const tip = notch
    ? [
        {
          x: end.x - ((end.x - prev.x) / len) * notch + ns[n].x * skew,
          y: end.y - ((end.y - prev.y) / len) * notch + ns[n].y * skew,
        },
      ]
    : []
  return outline([...left, ...tip, ...right.reverse()])
}

function band(center: Pt[], innerAt: (t: number) => number, outerAt: (t: number) => number): string {
  const ns = normals(center)
  const n = center.length - 1
  const outer: Pt[] = []
  const inner: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    outer.push({ x: center[i].x + ns[i].x * outerAt(t), y: center[i].y + ns[i].y * outerAt(t) })
    inner.push({ x: center[i].x + ns[i].x * innerAt(t), y: center[i].y + ns[i].y * innerAt(t) })
  }
  return outline([...outer, ...inner.reverse()])
}

function over(half: (t: number) => number, t0: number, t1: number): (t: number) => number {
  return (t) => half(t0 + (t1 - t0) * t)
}

function satin(center: Pt[], half: (t: number) => number, bias: number): string {
  return band(
    center,
    (t) => {
      const h = half(t)
      const fade = Math.sin(Math.PI * t)
      return bias * h * 0.5 - h * 0.22 * fade
    },
    (t) => {
      const h = half(t)
      const fade = Math.sin(Math.PI * t)
      return bias * h * 0.5 + h * 0.22 * fade
    },
  )
}

function edge(center: Pt[], half: (t: number) => number, side: number): string {
  return band(
    center,
    (t) => side * half(t) * (0.38 + 0.12 * Math.sin(Math.PI * t)),
    (t) => side * half(t) * (0.78 + 0.22 * Math.sin(Math.PI * t)),
  )
}

function slash(center: Pt[], t: number, width: number): string {
  const n = center.length - 1
  const i = Math.max(1, Math.min(n - 1, Math.round(t * n)))
  const p = center[i]
  const ns = normals(center)[i]
  const prev = center[i - 1]
  const next = center[i + 1]
  const len = Math.hypot(next.x - prev.x, next.y - prev.y) || 1
  const ux = (next.x - prev.x) / len
  const uy = (next.y - prev.y) / len
  const along = 2.1
  const shift = 1.6
  return outline([
    { x: p.x + ns.x * width - ux * along, y: p.y + ns.y * width - uy * along },
    { x: p.x - ns.x * width - ux * (along - shift), y: p.y - ns.y * width - uy * (along - shift) },
    { x: p.x - ns.x * width + ux * along, y: p.y - ns.y * width + uy * along },
    { x: p.x + ns.x * width + ux * (along - shift), y: p.y + ns.y * width + uy * (along - shift) },
  ])
}

function wash(dd: string, fill: string, opacity: number): string {
  const rule = 'fill-rule="evenodd" stroke="none"'
  return `<path d="${dd}" fill="#fff" ${rule}/><path d="${dd}" fill="${fill}" fill-opacity="${opacity}" ${rule}/>`
}

function veil(dd: string, fill: string, opacity: number): string {
  return `<path d="${dd}" fill="${fill}" fill-opacity="${opacity}" stroke="none" fill-rule="evenodd"/>`
}

function paintRibbon(
  center: Pt[],
  half: (t: number) => number,
  fill: string,
  opacity: number,
  extras: { notch?: number; skew?: number; shades?: Shade[]; sheens?: Sheen[]; crease?: number },
): string {
  let out = wash(ribbonPath(center, half, extras.notch ?? 0, extras.skew ?? 0), fill, opacity)
  for (const s of extras.shades ?? []) {
    const pts = sub(center, s.t0, s.t1)
    out += veil(edge(pts, over(half, s.t0, s.t1), s.side), SHADOW, s.opacity ?? 0.34)
  }
  for (const s of extras.sheens ?? []) {
    const pts = sub(center, s.t0, s.t1)
    out += veil(satin(pts, over(half, s.t0, s.t1), s.bias), LIGHT, s.opacity ?? 0.55)
  }
  if (extras.crease != null) out += veil(slash(center, extras.crease, half(extras.crease)), DEEP, 0.32)
  return out
}

export { BODY, DEEP, LIGHT, SHADOW, ellipse, cubicPts, wash, veil, paintRibbon }
export type { Pt }
