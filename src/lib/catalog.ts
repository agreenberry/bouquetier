import { NAMES } from './arrangement'

export const HERBARIUM_GROUPS = [
  { id: 'focal', label: 'Focal' },
  { id: 'line', label: 'Line' },
  { id: 'filler', label: 'Filler' },
  { id: 'accent', label: 'Accent' },
  { id: 'greenery', label: 'Greenery' },
] as const

const ROWS = [
  ['peony', 'focal'],
  ['ranunculus', 'focal'],
  ['anemone', 'focal'],
  ['cosmos', 'focal'],
  ['daisy', 'focal'],
  ['tulip', 'focal'],
  ['larkspur', 'line'],
  ['veronica', 'line'],
  ['breath', 'filler'],
  ['yarrow', 'filler'],
  ['sprays', 'filler'],
  ['tiny', 'filler'],
  ['leaves', 'filler'],
  ['berries', 'accent'],
  ['buds', 'accent'],
  ['forgetme', 'accent'],
  ['fern', 'greenery'],
  ['eucalyptus', 'greenery'],
  ['willow', 'greenery'],
] as const

export type CatalogId = (typeof ROWS)[number][0]
export type HerbariumGroupId = (typeof ROWS)[number][1]

export type CatalogEntry = {
  id: CatalogId
  group: HerbariumGroupId
  name: string
}

export const CATALOG: CatalogEntry[] = ROWS.map(([id, group]) => ({
  id,
  group,
  name: NAMES[id] ?? id,
}))

export function entriesIn(group: HerbariumGroupId): CatalogEntry[] {
  return CATALOG.filter((entry) => entry.group === group)
}
