import { Fragment } from 'react'
import { entriesIn } from '../lib/catalog'

type Props = {
  primary: string
  selected: string[]
  onChange: (selected: string[]) => void
}

export function FocalFlowers({ primary, selected, onChange }: Props) {
  const entries = entriesIn('focal')
  const primaryName = entries.find((entry) => entry.id === primary)?.name ?? primary
  const extras = entries.filter((entry) => entry.id !== primary)

  function toggle(id: string) {
    const without = selected.filter((species) => species !== primary && species !== id)
    onChange(selected.includes(id) ? without : [...without, id])
  }

  return (
    <fieldset>
      <legend>Focal flowers</legend>
      <div className="chips" id="focals">
        <input
          type="checkbox"
          name="focals"
          id="focals-primary"
          checked
          disabled
          onChange={() => undefined}
        />
        <label htmlFor="focals-primary" title="Focal flower for this drawing">
          {primaryName}
        </label>
        {extras.map((entry) => (
          <Fragment key={entry.id}>
            <input
              type="checkbox"
              name="focals"
              id={`focals-${entry.id}`}
              value={entry.id}
              checked={selected.includes(entry.id)}
              onChange={() => toggle(entry.id)}
            />
            <label htmlFor={`focals-${entry.id}`}>{entry.name}</label>
          </Fragment>
        ))}
      </div>
      <p className="note">Added flowers share the focal stems evenly.</p>
    </fieldset>
  )
}
