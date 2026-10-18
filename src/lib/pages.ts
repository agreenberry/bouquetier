export type AppPage = 'bouquet' | 'gallery' | 'missing'

export function pageFor(pathname: string): AppPage {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  if (path === base) return 'bouquet'
  if (path === `${base}/gallery`) return 'gallery'
  return 'missing'
}

export function bouquetHref(): string {
  return import.meta.env.BASE_URL
}

export function galleryHref(): string {
  return `${import.meta.env.BASE_URL}gallery`
}
