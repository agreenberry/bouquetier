/** Shared soft-wash: paper underpaint, translucent colour, no inked petal edge. */
import { G, mix } from './colour'
import { d, f2, qpt, qtan } from './geometry'
import type { Rng } from './rng'
import type { Point } from './types'

/** Rotation, x, y, scale x, scale y, path key, mix toward white, opacity, inner-wash opacity. */
export type WashRow = [number, number, number, number, number, string, number, number, number]

export type WashLayer = {
  rows: WashRow[]
  at?: string
  after?: string
  /** Pigment for this layer. Falls back to the bloom dye. */
  ink?: string
  /** Paler copy of each petal, same placement, scaled from the petal base. */
  veil?: number
}

export function group(transform: string | undefined, inner: string): string {
  return transform ? `<g transform="${transform}">${inner}</g>` : inner
}

function place(row: WashRow, rng: Rng, spin: number): string {
  const [rot, x, y, sx, sy] = row
  const turn = f2(rot + (spin ? rng.range(-spin, spin) : 0))
  const nudge = spin ? rng.range(0.98, 1.02) : 1
  const scx = sx * nudge
  const scy = sy * nudge
  const scale = Math.abs(scx - scy) < 0.001 ? f2(scx) : `${f2(scx)} ${f2(scy)}`
  const shift = x || y ? ` translate(${f2(x)} ${f2(y)})` : ''
  return `rotate(${turn})${shift} scale(${scale})`
}

export function paintWash(
  layers: WashLayer[],
  paths: Readonly<Record<string, string>>,
  colour: string,
  rng: Rng,
  spin = 3,
): string {
  const built = layers.map((layer) => ({
    ...layer,
    placed: layer.rows.map((row) => ({ row, tr: place(row, rng, spin) })),
  }))
  const white = built
    .map((layer) =>
      group(
        layer.at,
        layer.placed
          .map((p) => {
            const path = paths[p.row[5]]
            return path ? group(p.tr, `<path d="${path}" stroke="none" fill="#fff"/>`) : ''
          })
          .join(''),
      ),
    )
    .join('')
  const paint = built
    .map((layer) => {
      const petals = layer.placed
        .map((p) => {
          const path = paths[p.row[5]]
          if (!path) return ''
          const ink = layer.ink ?? colour
          const fill = mix(ink, '#FFFFFF', p.row[6])
          const body = `<path d="${path}" stroke="none" fill="${fill}" fill-opacity="${p.row[7]}"/>`
          const veil = layer.veil
            ? `<path d="${path}" stroke="none" fill="${mix(ink, '#FFFFFF', Math.min(0.92, p.row[6] + 0.42))}" fill-opacity="${p.row[7]}" transform="scale(${f2(layer.veil)})"/>`
            : ''
          const heart = p.row[8]
            ? `<path d="${path}" stroke="none" fill="${ink}" fill-opacity="${p.row[8]}" transform="scale(0.56)"/>`
            : ''
          return group(p.tr, body + veil + heart)
        })
        .join('')
      return group(layer.at, petals + (layer.after ?? ''))
    })
    .join('')
  return `<g fill="#fff">${white}</g>${paint}`
}

export function arc(
  n: number,
  key: string,
  sx: number,
  lift: number,
  opacity: number,
  from: number,
  to: number,
  opts?: { heart?: number; y?: number; sy?: number; x?: number },
): WashRow[] {
  const rows: WashRow[] = []
  const heart = opts?.heart ?? 0
  const y = opts?.y ?? 0
  const x = opts?.x ?? 0
  const sy = opts?.sy ?? sx
  const denom = Math.max(1, n - 1)
  for (let i = 0; i < n; i++) {
    rows.push([from + ((to - from) * i) / denom, x, y, sx, sy, key, lift, opacity, heart])
  }
  return rows
}

export function ring(
  n: number,
  key: string,
  sx: number,
  lift: number,
  opacity: number,
  opts?: { heart?: number; y?: number; rot?: number; sy?: number; x?: number },
): WashRow[] {
  const heart = opts?.heart ?? 0
  const y = opts?.y ?? 0
  const x = opts?.x ?? 0
  const rot0 = opts?.rot ?? 0
  const sy = opts?.sy ?? sx
  const rows: WashRow[] = []
  for (let i = 0; i < n; i++) rows.push([rot0 + (i * 360) / n, x, y, sx, sy, key, lift, opacity, heart])
  return rows
}

export function stem(path: string, width = 1.6): string {
  return `<path class="stem" d="${path}" fill="none" stroke="${G.fern}" stroke-width="${width}" stroke-linecap="round"/>`
}

export function qStem(b0: Point, c0: Point, end: Point, width = 1.4): string {
  return stem(d`M${b0.x} ${b0.y}Q${c0.x} ${c0.y} ${end.x} ${end.y}`, width)
}

export function washed(path: string, fill: string, opacity = 0.88): string {
  return `<path d="${path}" fill="#fff" stroke="none"/><path d="${path}" fill="${fill}" fill-opacity="${opacity}" stroke="none"/>`
}

export function veined(path: string, fill: string, opacity = 0.88, vein = 'M0 8L1 46'): string {
  return `${washed(path, fill, opacity)}<path d="${vein}" fill="none" stroke="${G.stem}" stroke-width="0.65" opacity="0.35" stroke-linecap="round"/>`
}

export function blob(cx: number, cy: number, rx: number, ry: number, fill: string, opacity = 0.86): string {
  const attrs = `cx="${f2(cx)}" cy="${f2(cy)}" rx="${f2(rx)}" ry="${f2(ry)}"`
  return `<ellipse ${attrs} fill="#fff"/><ellipse ${attrs} fill="${fill}" fill-opacity="${opacity}"/>`
}

export function disc(r: number, fill: string, opacity = 0.92): string {
  return `<circle r="${f2(r)}" fill="#fff"/><circle r="${f2(r)}" fill="${fill}" fill-opacity="${opacity}"/>`
}

export function spot(x: number, y: number, r: number, fill: string, opacity = 0.88): string {
  return `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}" fill-opacity="${opacity}"/>`
}

export function dots(n: number, radius: number, size: number, fill: string, rng: Rng, opacity = 0.85): string {
  let marks = ''
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.12, 0.12)
    const rr = radius * rng.range(0.88, 1.06)
    marks += spot(Math.cos(a) * rr, Math.sin(a) * rr, size * rng.range(0.75, 1.2), fill, opacity)
  }
  return marks
}

export function along(
  b0: Point,
  c0: Point,
  end: Point,
  n: number,
  t0: number,
  t1: number,
  each: (x: number, y: number, angle: number, u: number, i: number) => string,
): string {
  let marks = ''
  const denom = Math.max(1, n - 1)
  for (let i = 0; i < n; i++) {
    const u = i / denom
    const t = t0 + (t1 - t0) * u
    const p = qpt(b0, c0, end, t)
    marks += each(p.x, p.y, qtan(b0, c0, end, t), u, i)
  }
  return marks
}

export const SILHOUETTE = {
  lance: 'M0-2C11 2 14 32 4 64C1 74-3 68-8 50C-18 30-14 8 0-2Z',
  lobe: 'M0 2C10-8 22-4 20 12C18 26 8 32-2 24C-14 30-24 16-18 2C-22-10-8-6 0 2Z',
  needle: 'M0 0C4-2 5-34 1-72C0-80-2-80-1-72C-5-34-4-2 0 0Z',
  pinna: 'M0 2C9-4 16-14 8-32C4-40-2-42-6-34C-14-40-20-22-14-8C-16 2-8 6 0 2Z',
  sepal: 'M0 4C7-2 9-16 3-30C0-36-4-32-5-22C-10-28-12-12-7 0C-4 4-1 5 0 4Z',
  round: 'M0-2C14-16 32-6 34 12C36 28 20 40 4 34C-14 38-28 22-22 6C-26-8-10-12 0-2Z',
} as const

/** Leaf wash. A meadow dye shifts the green; stems stay botanical. */
export function leafWash(green: string, dye?: string): string {
  return dye ? mix(green, dye, 0.55) : green
}

export function claspLeaf(x: number, y: number, rot: number): string {
  return group(
    `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)}) scale(0.42)`,
    veined(SILHOUETTE.lance, '#8EA37A'),
  )
}
