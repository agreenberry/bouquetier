import type { ArtMeta, Piece } from '../types.js'
import { stemCurve } from './stem.js'

const D = Math.PI / 180
type Pt = [number, number]

/** True when the piece is drawn at the end of a planter stem (render.ts draws that stem). */
export const stemmed = (p: Piece, m: ArtMeta): boolean =>
  p.len > 0 && p.group !== 'tuck' && (p.role === 'bloom' || (p.role === 'filler' && m.head === true))

/** Maps a point of the symbol to the page, exactly as render.ts places the piece. */
export function placeArt(p: Piece, m: ArtMeta): (u: number, v: number) => Pt {
  const tuck = p.group === 'tuck'
  const [x, y] = stemmed(p, m) ? stemCurve(p).end : [p.x, p.y]
  const s = p.role === 'bloom' && !tuck ? p.scale * 1.08 : p.scale
  const [cx, cy] = tuck ? m.center : [0, 0]
  const r = p.rot * D, c = Math.cos(r), sn = Math.sin(r)
  return (u, v) => {
    const lx = (u - cx) * s * (p.mirror ? -1 : 1), ly = (v - cy) * s
    return [x + lx * c - ly * sn, y + lx * sn + ly * c]
  }
}

/** The four corners of the piece's drawn box, on the page: everything drawn lies within them. */
export function artCorners(p: Piece, m: ArtMeta): Pt[] {
  const at = placeArt(p, m), [bx, by, bw, bh] = m.box
  return [at(bx, by), at(bx + bw, by), at(bx, by + bh), at(bx + bw, by + bh)]
}

/**
 * Points round the piece's drawn art: its box with the corners rounded off, since painted heads and
 * leaves are round-ish and seldom fill a box corner. For how deep the art really reaches into the box.
 */
// a superellipse (exponent 4) through a box's edge midpoints: square-ish, its corners at ~84%
const RIM: Pt[] = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
  const k = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25)
  return [c * k, s * k] as Pt
})

/**
 * Points round the piece's drawn art: its box with the corners rounded off, since painted heads and
 * leaves are round-ish and seldom fill a box corner. For how deep the art really reaches into the box.
 */
export function artRim(p: Piece, m: ArtMeta): Pt[] {
  const at = placeArt(p, m), [bx, by, bw, bh] = m.box, cx = bx + bw / 2, cy = by + bh / 2
  return RIM.map(([c, s]) => at(cx + (bw / 2) * c, cy + (bh / 2) * s))
}

/** The centre of the piece's drawn box on the page, and a radius that holds all of artRim. */
export function artDisc(p: Piece, m: ArtMeta): { x: number; y: number; r: number } {
  const [bx, by, bw, bh] = m.box, [x, y] = placeArt(p, m)(bx + bw / 2, by + bh / 2)
  const s = p.role === 'bloom' && p.group !== 'tuck' ? p.scale * 1.08 : p.scale
  return { x, y, r: (Math.hypot(bw, bh) / 2) * s }
}
