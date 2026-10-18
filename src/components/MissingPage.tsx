import { bouquetHref, herbariumHref } from '../lib/pages'
import { SiteHeader } from './SiteHeader'

export function MissingPage() {
  return (
    <div className="wrap">
      <SiteHeader current="missing" lede="This page is not in the book." />
      <p className="note">
        <a href={bouquetHref()}>Bouquet</a>
        {' · '}
        <a href={herbariumHref()}>Herbarium</a>
      </p>
    </div>
  )
}
