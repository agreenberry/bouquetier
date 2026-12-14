import type { BloomOptions, Corner, Size } from '../types'

export type OutlinePoint = { x: number; y: number; normal: number; along: number }
export type Outline = {
  length: number
  at(s: number): OutlinePoint
  corners: { s: number; x: number; y: number; normals: number[]; name?: Corner }[]
  outside(x: number, y: number): number
  project(x: number, y: number): { s: number; x: number; y: number }
  d: string
  insetD(px: number): string
}

export type Pt = [number, number]
export type CornerSpec = { i: number; name?: Corner; normals?: number[] }

export const STEP = 2
const DEG = 180 / Math.PI
export const f = (n: number) => String(+n.toFixed(2))
// outward normals live in [-90, 270) so that left = 180 and up = -90
const normN = (a: number) => ((((a + 90) % 360) + 360) % 360) - 90
const normA = (a: number) => { const m = ((((a + 180) % 360) + 360) % 360) - 180; return m === -180 ? 180 : m }

// pts: closed polygon, clockwise on screen (y down), no repeated end point
export function build(pts: Pt[], specs: CornerSpec[], d: string, insetD: (px: number) => string): Outline {
  const n = pts.length
  const cum: number[] = [0]
  const segAlong: number[] = []
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n]
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]))
    segAlong.push(Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG)
  }
  const length = cum[n]
  const segAt = (i: number, t: number): OutlinePoint => {
    const a = pts[i], b = pts[(i + 1) % n]
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, along: normA(segAlong[i]), normal: normN(segAlong[i] - 90) }
  }
  const at = (s: number): OutlinePoint => {
    const w = ((s % length) + length) % length
    let lo = 0, hi = n - 1
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= w) lo = mid; else hi = mid - 1 }
    const len = cum[lo + 1] - cum[lo]
    return segAt(lo, len > 0 ? (w - cum[lo]) / len : 0)
  }
  const nearest = (x: number, y: number) => {
    let best = Infinity, bs = 0, bx = 0, by = 0
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n]
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0
      const px = a[0] + dx * t, py = a[1] + dy * t
      const dist = Math.hypot(x - px, y - py)
      if (dist < best) { best = dist; bs = cum[i] + t * Math.sqrt(l2); bx = px; by = py }
    }
    return { dist: best, s: bs, x: bx, y: by }
  }
  const inside = (x: number, y: number) => {
    let c = false
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n]
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c
    }
    return c
  }
  const corners = specs.map(c => {
    let normals = c.normals
    if (!normals) {
      const before = normN(segAlong[(c.i + n - 1) % n] - 90), after = normN(segAlong[c.i] - 90)
      normals = Math.abs(before - after) < 1 ? [after] : [before, after].sort((p, q) => p - q)
    }
    return { s: cum[c.i], x: pts[c.i][0], y: pts[c.i][1], normals, ...(c.name ? { name: c.name } : {}) }
  })
  return {
    length, at, corners, d, insetD,
    outside: (x, y) => (inside(x, y) ? 0 : nearest(x, y).dist),
    project: (x, y) => { const { s, x: px, y: py } = nearest(x, y); return { s, x: px, y: py } },
  }
}

function rect({ width: w, height: h }: Size): Outline {
  return build(
    [[0, 0], [w, 0], [w, h], [0, h]],
    [{ i: 0, name: 'tl' }, { i: 1, name: 'tr' }, { i: 2, name: 'br' }, { i: 3, name: 'bl' }],
    `M0 0H${f(w)}V${f(h)}H0Z`,
    px => `M${f(px)} ${f(px)}H${f(w - px)}V${f(h - px)}H${f(px)}Z`,
  )
}

const ellipseLen = (a: number, b: number) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))

// semicircle (elliptical when the box is shallower than width/2) on top of a rectangle
function arch({ width: w, height: h }: Size): Outline {
  const rx = w / 2, ry = Math.min(rx, h)
  const n = Math.max(4, Math.ceil(ellipseLen(rx, ry) / 2 / STEP))
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = Math.PI + (Math.PI * i) / n
    pts.push([rx + rx * Math.cos(t), ry + ry * Math.sin(t)])
  }
  pts.push([w, h], [0, h])
  const inset = (px: number) => {
    const x = Math.max(0, rx - px), y = Math.max(0, ry - px)
    return `M${f(px)} ${f(ry)}A${f(x)} ${f(y)} 0 0 1 ${f(w - px)} ${f(ry)}V${f(h - px)}H${f(px)}Z`
  }
  return build(
    pts,
    [{ i: 0, name: 'tl', normals: [180] }, { i: n, name: 'tr', normals: [0] }, { i: n + 1, name: 'br', normals: [0, 90] }, { i: n + 2, name: 'bl', normals: [90, 180] }],
    `M0 ${f(ry)}A${f(rx)} ${f(ry)} 0 0 1 ${f(w)} ${f(ry)}V${f(h)}H0Z`,
    inset,
  )
}

function oval({ width: w, height: h }: Size): Outline {
  const a = w / 2, b = h / 2
  const n = Math.max(8, Math.ceil(ellipseLen(a, b) / STEP / 4) * 4)
  const t0 = (5 * Math.PI) / 4
  const pts: Pt[] = []
  const nrm = (t: number) => normN(Math.atan2(Math.sin(t) / b, Math.cos(t) / a) * DEG)
  for (let i = 0; i < n; i++) {
    const t = t0 + (2 * Math.PI * i) / n
    pts.push([a + a * Math.cos(t), b + b * Math.sin(t)])
  }
  const names: Corner[] = ['tl', 'tr', 'br', 'bl']
  const ell = (rx: number, ry: number) => `M${f(a - rx)} ${f(b)}A${f(rx)} ${f(ry)} 0 1 1 ${f(a + rx)} ${f(b)}A${f(rx)} ${f(ry)} 0 1 1 ${f(a - rx)} ${f(b)}Z`
  return build(
    pts,
    names.map((name, k) => ({ i: (k * n) / 4, name, normals: [nrm(t0 + (Math.PI / 2) * k)] })),
    ell(a, b),
    px => ell(Math.max(0, a - px), Math.max(0, b - px)),
  )
}

// custom path strings: the parser loads with the art (see path.ts), so pages that never use one don't download it
type Custom = (src: string, size: Size) => Outline
let custom: Custom | undefined
/** Hand the outline module the path parser once it has loaded. */
export function setCustom(fn: Custom): void { custom = fn }

let checked = ''
/** Why a shape can't be used (`undefined` when it can): checked once, when options are resolved. */
export function shapeError(shape: BloomOptions['shape']): string | undefined {
  if (!shape || shape === 'rect' || shape === 'arch' || shape === 'oval' || shape === checked || !custom) return undefined
  try {
    custom(shape, { width: 100, height: 100 })
    checked = shape
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}

export function outlineFor(shape: BloomOptions['shape'], size: Size): Outline {
  if (!shape || shape === 'rect') return rect(size)
  if (shape === 'arch') return arch(size)
  if (shape === 'oval') return oval(size)
  try {
    if (!custom) throw new Error('path shapes not loaded')
    return custom(shape, size)
  } catch (e) {
    console.warn(`bouquetier: unsupported shape path (${e instanceof Error ? e.message : e}); using rect`)
    return rect(size)
  }
}
