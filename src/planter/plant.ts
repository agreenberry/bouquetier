import { rngFrom } from '../rng.js'
import type { ArtMeta, BloomOptions, Piece, Size } from '../types.js'
import { garland } from './garland.js'
import { layoutSpecs, MIRRORED } from './layouts.js'
import { resolveOptions, type Resolved, type Warn } from './options.js'
import { outlineFor, type Outline } from './outline.js'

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
  const mirror = o.layout === 'crescent' && o.symmetric && MIRRORED.has(o.shape)
  for (const spec of layoutSpecs(o, outline)) pieces.push(...garland(rng, spec, outline, o, meta))
  if (mirror) {
    pieces = pieces.concat(pieces.map((p) => mirrored(p, outline, size.width)))
  }
  const order = new Map(pieces.map((p, i) => [p, i]))
  pieces.sort((a, b) => a.z - b.z || order.get(a)! - order.get(b)!)
  return { pieces, outline, options: o, size }
}
