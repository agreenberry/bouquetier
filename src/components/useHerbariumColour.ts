import { useSyncExternalStore } from 'react'
import type { CatalogId } from '../lib/catalog'
import { colourFor, subscribeHerbariumColours } from '../lib/herbarium-colour'

export function useHerbariumColour(id: CatalogId) {
  return useSyncExternalStore(subscribeHerbariumColours, () => colourFor(id))
}
