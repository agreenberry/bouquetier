import type { Rng } from '../../src/rng'
import type { BloomKind, GreenKind, Kind, Role, View } from '../../src/types'
import { bed, fleck, stemLeaf } from './extras'
import { FILLER_DRAWERS } from './filler'
import { FLOWER_DRAWERS, type Drawn } from './flowers'
import { GREEN_DRAWERS } from './greenery'

export type { Drawn }

export type DrawerEntry = {
  role: Role
  views: View[]
  lengths?: number[]
  /** A head only: the planter draws its stem. */
  head?: true
  draw(rng: Rng, view: View, length?: number): Drawn
}

const LENGTHS = [50, 80, 120]
const one: View[] = ['one']

const blooms = Object.fromEntries(
  Object.entries(FLOWER_DRAWERS).map(([k, d]) => [k, { role: 'bloom', views: d.views, draw: d.draw }]),
) as Record<BloomKind, DrawerEntry>
const greens = Object.fromEntries(
  Object.entries(GREEN_DRAWERS).map(([k, fn]) => [k, { role: 'greenery', views: one, lengths: LENGTHS, draw: (rng: Rng, _v: View, len = 80) => fn(rng, len) }]),
) as Record<GreenKind, DrawerEntry>

/** Every drawer the bake reads, keyed by kind name (plus bed, fleck and leaf). */
export const DRAWERS: Record<Kind | 'bed' | 'fleck' | 'leaf', DrawerEntry> = {
  ...blooms,
  ...greens,
  larkspur: { role: 'filler', views: one, lengths: LENGTHS, draw: (rng, _v, len = 80) => FILLER_DRAWERS.larkspur(rng, len) },
  buds: { role: 'filler', views: one, lengths: LENGTHS, draw: (rng, _v, len = 80) => FILLER_DRAWERS.buds(rng, len) },
  "queen anne's lace": { role: 'filler', views: one, head: true, draw: (rng) => FILLER_DRAWERS.queenAnnesHead(rng) },
  "baby's breath": { role: 'filler', views: one, head: true, draw: (rng) => FILLER_DRAWERS.babysBreathHead(rng) },
  bed: { role: 'bed', views: one, draw: (rng) => bed(rng, 1) },
  fleck: { role: 'fleck', views: one, draw: (rng) => fleck(rng) },
  leaf: { role: 'leaf', views: one, draw: (rng) => stemLeaf(rng) },
}
