import { CATALOG, HERBARIUM_GROUPS, type CatalogId } from '../lib/catalog'
import { herbariumHref } from '../lib/pages'
import { flowerViews } from '../lib/specimen'
import { SiteHeader } from './SiteHeader'

function Drawing({ title, svg }: { title: string; svg: string | null }) {
  return (
    <section className="flower-detail">
      <h3>{title}</h3>
      {svg ? (
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p className="note pending">This view did not draw.</p>
      )}
    </section>
  )
}

export function FlowerDetails({ id }: { id: CatalogId }) {
  const entry = CATALOG.find((flower) => flower.id === id)
  const group = HERBARIUM_GROUPS.find((item) => item.id === entry?.group)
  const lede =
    id === 'peony'
      ? 'The bloom on its own, then on a stem, then from the side.'
      : 'The bloom on its own, then on a stem. A side view will join these.'
  let views: { bloom: string; stem: string; side?: string } | null = null
  try {
    views = flowerViews(id)
  } catch {
    views = null
  }

  return (
    <div className="wrap">
      <SiteHeader
        current="herbarium"
        lede={lede}
      />
      <p className="flower-back">
        <a href={herbariumHref()}>Herbarium</a>
      </p>
      <h2 className="flower-title">{entry?.name ?? id}</h2>
      {group ? <p className="lbl">{group.label}</p> : null}
      <div className="flower-details">
        <Drawing title="Bloom" svg={views?.bloom ?? null} />
        <Drawing title="On a stem" svg={views?.stem ?? null} />
        {views?.side ? (
          <Drawing title="Side view" svg={views.side} />
        ) : (
          <section className="flower-detail">
            <h3>Side view</h3>
            <p className="note pending">Side view comes later.</p>
          </section>
        )}
      </div>
    </div>
  )
}
