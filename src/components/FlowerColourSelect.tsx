import { CATALOG, type CatalogId } from '../lib/catalog'
import { FLORAL_PALETTE, setHerbariumColour } from '../lib/herbarium-colour'
import { useHerbariumColour } from './useHerbariumColour'

export function FlowerColourSelect({ id }: { id: CatalogId }) {
  const colour = useHerbariumColour(id)
  const name = CATALOG.find((entry) => entry.id === id)?.name ?? id
  return (
    <label className="flower-colour" data-flower={id} data-colour={colour.id}>
      <span className="sw" style={{ background: colour.hex }} aria-hidden="true" />
      <span>Colour</span>
      <select
        aria-label={`${name} colour`}
        value={colour.id}
        onChange={(event) => setHerbariumColour(id, event.target.value)}
      >
        {FLORAL_PALETTE.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  )
}
