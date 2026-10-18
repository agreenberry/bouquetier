import type { CatalogEntry } from '../lib/catalog'
import { flowerHref } from '../lib/pages'
import { specimenSvg } from '../lib/specimen'

export function FlowerCard({ entry }: { entry: CatalogEntry }) {
  let svg = ''
  let failed = false
  try {
    svg = specimenSvg(entry.id)
  } catch {
    failed = true
  }

  return (
    <a className="flower-card-link" href={flowerHref(entry.id)}>
      <figure className="flower-card">
        {failed ? (
          <p className="note">This flower did not draw.</p>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        )}
        <figcaption>{entry.name}</figcaption>
      </figure>
    </a>
  )
}
