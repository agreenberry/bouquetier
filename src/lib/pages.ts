import { CATALOG, type CatalogId } from './catalog'

export type SitePage = 'bouquet' | 'gallery' | 'missing'

export type ResolvedPage =
  | { kind: 'bouquet' }
  | { kind: 'gallery' }
  | { kind: 'flower'; id: CatalogId }
  | { kind: 'missing' }

export function pageFor(pathname: string): ResolvedPage {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  if (path === base) return { kind: 'bouquet' }
  if (path === `${base}/gallery`) return { kind: 'gallery' }
  const prefix = `${base}/gallery/`
  if (path.startsWith(prefix)) {
    const name = decodeURIComponent(path.slice(prefix.length))
    const entry = CATALOG.find((flower) => flower.id === name)
    if (entry) return { kind: 'flower', id: entry.id }
  }
  return { kind: 'missing' }
}

export function bouquetHref(): string {
  return import.meta.env.BASE_URL
}

export function galleryHref(): string {
  return `${import.meta.env.BASE_URL}gallery`
}

export function flowerHref(id: CatalogId): string {
  return `${import.meta.env.BASE_URL}gallery/${id}`
}
