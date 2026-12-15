export type BloomKind = 'tulip' | 'rose' | 'peony' | 'cosmos' | 'anemone' | 'daisy' | 'sweet pea' | 'hyacinth' | 'snapdragon'
export type GreenKind = 'fern' | 'eucalyptus' | 'olive' | 'sprig' | 'grass' | 'tendril'
export type FillerKind = "baby's breath" | "queen anne's lace" | 'larkspur' | 'buds'
export type Kind = BloomKind | GreenKind | FillerKind
export type Role = 'bloom' | 'greenery' | 'filler' | 'bed' | 'fleck' | 'leaf'
export type View = 'side' | 'three' | 'top' | 'one'
export type ArtMeta = {
  id: string                       // symbol id, e.g. 'bq-rose-three-2'
  kind: Kind | 'bed' | 'fleck' | 'leaf'
  role: Role
  view: View
  box: [number, number, number, number]   // x, y, w, h in symbol units; attach point is always (0,0)
  center: [number, number]         // visual centre of a head (used for tucked blooms)
  length?: number                  // drawn length, for greenery and whole-piece filler
  head?: boolean                   // filler drawn as a head on a planter stem (QA lace, baby's breath)
}
export type Library = { symbols: string; meta: ArtMeta[] }
export type Size = { width: number; height: number }
export type Corner = 'tl' | 'tr' | 'br' | 'bl'
export type FlowerSpec = Kind | { kind: Kind; color?: string }
export type BloomOptions = {
  layout?: 'frame' | 'corners' | 'edge' | 'crescent'
  corners?: Corner[]
  edge?: 'top' | 'right' | 'bottom' | 'left'
  symmetric?: boolean             // crescent: mirror the left arc onto the right (symmetric shapes only)
  shape?: 'rect' | 'arch' | 'oval' | string
  flowers?: FlowerSpec[]
  palette?: string | string[]
  greens?: 'garden' | 'sage' | 'forest' | 'olive' | string
  density?: number; wildness?: number; overlap?: number; reach?: number
  greenery?: number               // 0–1: the ratio of greens to blooms
  size?: number
  seed?: string
  grow?: boolean | 'visible'
}
export type Piece = {
  art: string            // symbol id
  role: Role
  kind: ArtMeta['kind']
  x: number; y: number   // base (attach) point, px, origin = element's top-left
  dir: number            // growth direction, degrees
  normals: number[]      // outward normals where it grows (1 on an edge, 2 at a corner)
  len: number            // stem length px; 0 = no planter stem
  bend?: number          // signed sideways bow of the stem, px (see planter/stem.ts); set on every piece with len > 0
  rot: number            // rotation applied to the symbol, degrees
  scale: number
  mirror: boolean
  color?: string
  z: number
  delay: number          // seconds
  group: 'knot' | 'arm' | 'tail' | 'tuck' | 'wisp' | 'bed' | 'fleck' | 'stem-leaf'
  anchor: { s: number; lateral: number }   // outline distance + offset along the normal, for resize
}
