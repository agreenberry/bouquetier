import { Fragment } from 'react'

type ChipOption = [value: string, label: string, colour?: string]

type Props = {
  id: string
  legend: string
  value: string
  options: ChipOption[]
  onChange: (value: string) => void
}

export function ChipGroup({ id, legend, value, options, onChange }: Props) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="chips" id={id}>
        {options.map(([v, label, colour]) => (
          <Fragment key={v}>
            <input
              type="radio"
              name={id}
              id={`${id}-${v}`}
              value={v}
              checked={v === value}
              onChange={() => onChange(v)}
            />
            <label htmlFor={`${id}-${v}`}>
              {colour ? <span className="sw" style={{ background: colour }} /> : null}
              {label}
            </label>
          </Fragment>
        ))}
      </div>
    </fieldset>
  )
}
