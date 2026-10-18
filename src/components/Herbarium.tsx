import { entriesIn, HERBARIUM_GROUPS } from '../lib/catalog'
import { FlowerCard } from './FlowerCard'
import { SiteHeader } from './SiteHeader'

export function Herbarium() {
  return (
    <div className="wrap">
      <SiteHeader
        current="herbarium"
        lede="Each form, drawn once, so a change in the drawing shows up here."
      />
      <div className="flower-bench">
        <nav className="flower-index" aria-label="Flower groups">
          {HERBARIUM_GROUPS.map((group) => (
            <a key={group.id} href={`#${group.id}`}>
              {group.label}
            </a>
          ))}
        </nav>
        <div>
          {HERBARIUM_GROUPS.map((group) => (
            <section key={group.id} id={group.id} className="flower-group">
              <h2>{group.label}</h2>
              <div className="flower-grid">
                {entriesIn(group.id).map((entry) => (
                  <FlowerCard key={entry.id} entry={entry} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
