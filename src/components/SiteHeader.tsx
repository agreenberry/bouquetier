import type { SitePage } from '../lib/pages'
import { bouquetHref, herbariumHref } from '../lib/pages'

export function SiteHeader({ current, lede }: { current: SitePage; lede: string }) {
  return (
    <header>
      <a href={bouquetHref()} aria-current={current === 'bouquet' ? 'page' : undefined}>
        <h1>Bouquetier</h1>
      </a>
      <span className="sub">
        {current === 'herbarium' ? 'the flowers on hand' : 'arranged by rule, grown by chance'}
      </span>
      <nav className="site-nav" aria-label="Pages">
        <a href={bouquetHref()} aria-current={current === 'bouquet' ? 'page' : undefined}>
          Bouquet
        </a>
        <a href={herbariumHref()} aria-current={current === 'herbarium' ? 'page' : undefined}>
          Herbarium
        </a>
      </nav>
      <p>{lede}</p>
    </header>
  )
}
