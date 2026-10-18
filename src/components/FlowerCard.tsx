import type { CatalogEntry } from '../lib/catalog'
import { flowerHref } from '../lib/pages'
import { specimenSvg } from '../lib/specimen'
import { FlowerColourSelect } from './FlowerColourSelect'
import { useHerbariumColour } from './useHerbariumColour'

export function FlowerCard({ entry }: { entry: CatalogEntry }) {
  const colour = useHerbariumColour(entry.id)
  let svg = ''
  let failed = false
  try {
    svg = specimenSvg(entry.id, colour)
  } catch {
    failed = true
  }

  return (
    <figure className="flower-card">
      <a className="flower-card-link" href={flowerHref(entry.id)}>
        {failed ? (
          <p className="note">This flower did not draw.</p>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        )}
        <figcaption>{entry.name}</figcaption>
      </a>
      <FlowerColourSelect id={entry.id} />
    </figure>
  )
}
