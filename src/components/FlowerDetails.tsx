import { CATALOG, HERBARIUM_GROUPS, type CatalogId } from '../lib/catalog'
import { herbariumHref } from '../lib/pages'
import { flowerViews } from '../lib/specimen'
import { FlowerColourSelect } from './FlowerColourSelect'
import { useHerbariumColour } from './useHerbariumColour'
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
  const colour = useHerbariumColour(id)
  const entry = CATALOG.find((flower) => flower.id === id)
  const group = HERBARIUM_GROUPS.find((item) => item.id === entry?.group)
  let views: { bloom: string; stem: string; side: string } | null = null
  try {
    views = flowerViews(id, colour)
  } catch {
    views = null
  }

  return (
    <div className="wrap">
      <SiteHeader
        current="herbarium"
        lede="The bloom on its own, then on a stem, then from the side."
      />
      <div className="flower-back">
        <a className="back" href={herbariumHref()}>
          Back
        </a>
        <nav aria-label="Breadcrumb">
          <ol>
            <li>
              <a href={herbariumHref()}>Herbarium</a>
            </li>
            <li aria-current="page">{entry?.name ?? id}</li>
          </ol>
        </nav>
      </div>
      <h2 className="flower-title">{entry?.name ?? id}</h2>
      {group ? <p className="lbl">{group.label}</p> : null}
      <FlowerColourSelect id={id} />
      <div className="flower-details">
        <Drawing title="Bloom" svg={views?.bloom ?? null} />
        <Drawing title="On a stem" svg={views?.stem ?? null} />
        <Drawing title="Side view" svg={views?.side ?? null} />
      </div>
    </div>
  )
}
