import { CATALOG, type CatalogId } from './catalog'
import { BLOOMS, WHITE, type BloomColour } from './colour'

/** Meadow dyes a specimen can take. No species defines a narrower palette. */
export const FLORAL_PALETTE: readonly BloomColour[] = [...BLOOMS, WHITE]

const STORAGE_KEY = 'bouquetier-herbarium-colours'

type Picks = Partial<Record<CatalogId, string>>

let picks: Picks = readPicks()
const listeners = new Set<() => void>()

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

function readPicks(): Picks {
  const saved = storage()?.getItem(STORAGE_KEY)
  if (!saved) return {}
  try {
    const parsed: unknown = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const next: Picks = {}
    for (const entry of CATALOG) {
      const value = (parsed as Record<string, unknown>)[entry.id]
      if (typeof value === 'string' && FLORAL_PALETTE.some((colour) => colour.id === value)) {
        next[entry.id] = value
      }
    }
    return next
  } catch {
    return {}
  }
}

function publish(next: Picks) {
  picks = next
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(picks))
  } catch {
    /* session storage can be blocked */
  }
  listeners.forEach((listener) => listener())
}

/** Stable dye for a card that has not been chosen yet. Catalog order, not Math.random. */
export function alternatedColour(id: CatalogId): BloomColour {
  const index = CATALOG.findIndex((entry) => entry.id === id)
  const slot = index < 0 ? 0 : index
  return FLORAL_PALETTE[slot % FLORAL_PALETTE.length]
}

export function colourFor(id: CatalogId): BloomColour {
  const pick = picks[id]
  const chosen = pick ? FLORAL_PALETTE.find((colour) => colour.id === pick) : undefined
  return chosen ?? alternatedColour(id)
}

export function setHerbariumColour(id: CatalogId, colourId: string) {
  if (!FLORAL_PALETTE.some((colour) => colour.id === colourId)) return
  if (picks[id] === colourId) return
  publish({ ...picks, [id]: colourId })
}

export function subscribeHerbariumColours(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
