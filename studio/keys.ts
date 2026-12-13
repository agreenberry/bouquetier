import type { View } from '../src/types'

export type Keeper = { kind: string; view: View; seed: string; length?: number }

export const slugOf = (kind: string): string => kind.toLowerCase().replace(/'/g, '').replace(/\s+/g, '-')

/** Seed name for the n-th (1-based) draw of a kind, view and optional length. */
export const seedOf = (kind: string, view: View, n: number, length?: number): string =>
  length === undefined ? `${slugOf(kind)}-${view}-${n}` : `${slugOf(kind)}-${view}-${length}-${n}`
