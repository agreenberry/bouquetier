import type { SitePage } from '../lib/pages'
import { bouquetHref, galleryHref } from '../lib/pages'

export function SiteHeader({ current, lede }: { current: SitePage; lede: string }) {
  return (
    <header>
      <a href={bouquetHref()} aria-current={current === 'bouquet' ? 'page' : undefined}>
        <h1>Bouquetier</h1>
      </a>
      <span className="sub">
        {current === 'gallery' ? 'the flowers on hand' : 'arranged by rule, grown by chance'}
      </span>
      <nav className="site-nav" aria-label="Pages">
        <a href={bouquetHref()} aria-current={current === 'bouquet' ? 'page' : undefined}>
          Bouquet
        </a>
        <a href={galleryHref()} aria-current={current === 'gallery' ? 'page' : undefined}>
          Flowers
        </a>
      </nav>
      <p>{lede}</p>
    </header>
  )
}
