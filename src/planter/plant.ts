import { rngFrom } from '../rng'
import type { ArtMeta, BloomOptions, Piece, Size } from '../types'
import { garland } from './garland'
import { faceSun, sunAngleAt } from './directions'
import { layoutSpecs, MIRRORED } from './layouts'
import { resolveOptions, type Resolved, type Warn } from './options'
import { stemAt } from './stem'
import { outlineFor, type Outline } from './outline'

export type Garden = { pieces: Piece[]; outline: Outline; options: Resolved; size: Size }

const D = Math.PI / 180

/** The same piece reflected across the box's vertical centre line. */
function mirrored(p: Piece, outline: Outline, width: number): Piece {
  const x = width - p.x
  const pr = outline.project(x, p.y), n = outline.at(pr.s).normal * D
  const lateral = (x - pr.x) * Math.cos(n) + (p.y - pr.y) * Math.sin(n)
  const q: Piece = {
    ...p, x, dir: 180 - p.dir, rot: -p.rot, mirror: !p.mirror,
    normals: p.normals.map((a) => 180 - a), anchor: { s: pr.s, lateral },
  }
  if (p.bend !== undefined) q.bend = -p.bend
  return q
}

export function plant(options: BloomOptions | undefined, size: Size, meta: ArtMeta[], warn?: Warn): Garden {
  const o = resolveOptions(options, meta, warn)
  const outline = outlineFor(o.shape, size)
  if (!(size.width > 0) || !(size.height > 0)) return { pieces: [], outline, options: o, size }
  const rng = rngFrom(o.seed)
  let pieces: Piece[] = []
  const mirror = o.layout === 'crescent' && MIRRORED.has(o.shape)
  // mirroring flips rot, so a mirrored crescent grows un-sunned and turns its heads toward the sun afterwards
  const go = mirror ? { ...o, sun: undefined } : o
  for (const spec of layoutSpecs(o, outline)) pieces.push(...garland(rng, spec, outline, go, meta, size))
  if (mirror) {
    pieces = pieces.concat(pieces.map((p) => mirrored(p, outline, size.width)))
    if (o.sun) {
      const sunRng = rngFrom(o.seed + ':sun@crescent')
      for (const p of pieces) {
        if (!p.art.includes('-side-') && !p.art.includes('-three-')) continue
        const h = p.len > 0 ? stemAt(p, 1) : p
        p.rot = faceSun(sunRng, p.rot, sunAngleAt(o.sun, h.x, h.y, size))
      }
    }
  }
  const order = new Map(pieces.map((p, i) => [p, i]))
  pieces.sort((a, b) => a.z - b.z || order.get(a)! - order.get(b)!)
  return { pieces, outline, options: o, size }
}
