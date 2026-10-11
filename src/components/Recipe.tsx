import { HARMONIES, WHITE, type Scheme } from '../lib/colour'
import { NAMES } from '../lib/generate'
import type { FormTally, RuleCheck } from '../lib/types'

type Props = {
  scheme: Scheme
  tally: (role: string) => FormTally
  recolour: boolean
  checks: RuleCheck[]
}

function swatch(hex: string) {
  return <span className="sw" style={{ background: hex }} />
}

function formatTally(t: FormTally): string {
  return Object.entries(t)
    .map(
      ([k, v]) =>
        `${NAMES[k as keyof typeof NAMES] ?? k} ×${v.n}${
          v.c.size ? ' in ' + [...v.c].join(' & ') : ''
        }`,
    )
    .join('; ')
}

export function Recipe({ scheme: S, tally, recolour, checks }: Props) {
  const T = (role: string) => formatTally(tally(role))
  const misses = checks.filter((c) => !c.ok)
  const wisp = T('wisp')
  const drape = T('drape')
  return (
    <section className="box" aria-label="Recipe" id="recipe">
      <div>
        <p className="lbl">Recipe</p>
        <h2>
          {HARMONIES[S.harmony as keyof typeof HARMONIES] ?? S.harmony} on {S.key.name}
        </h2>
      </div>
      <div className="palette">
        <span>
          {swatch(S.key.hex)}
          {S.key.name} <em>key</em>
        </span>
        <span>
          {swatch(S.support.hex)}
          {S.support.name} <em>support</em>
        </span>
        <span>
          {swatch(S.accent.hex)}
          {S.accent.name} <em>accent</em>
        </span>
        <span>
          {swatch(WHITE.hex)}
          White & greens <em>neutral</em>
        </span>
      </div>
      {S.note ? <p className="note">{S.note}</p> : null}
      <ol className="steps">
        <li>
          <span>
            <b>Greenery</b> · {T('greenery')} <span className="why">sets the outline</span>
          </span>
        </li>
        <li>
          <span>
            <b>Line</b> · {T('line')} <span className="why">height and width</span>
          </span>
        </li>
        <li>
          <span>
            <b>Focal</b> · {T('focal')} <span className="why">at the visual centre</span>
          </span>
        </li>
        <li>
          <span>
            <b>Secondary</b> · {T('secondary')} <span className="why">ringing the focal</span>
          </span>
        </li>
        <li>
          <span>
            <b>Filler</b> · {T('filler')} <span className="why">softens the gaps</span>
          </span>
        </li>
        <li>
          <span>
            <b>Fill</b> · {T('fill') || 'none needed'}{' '}
            <span className="why">tucked into what&apos;s left</span>
          </span>
        </li>
        <li>
          <span>
            <b>Accent</b> · {T('accent')} <span className="why">the last tenth</span>
          </span>
        </li>
        {wisp ? (
          <li>
            <span>
              <b>Sprays</b> · {wisp} <span className="why">reaching out around the edge</span>
            </span>
          </li>
        ) : null}
        {drape ? (
          <li>
            <span>
              <b>Drapes</b> · {drape} <span className="why">dipping over the binding</span>
            </span>
          </li>
        ) : null}
      </ol>
      {recolour ? (
        <p className="note">
          The accent came in under 6%, so the outermost secondary bloom was recoloured in{' '}
          {S.accent.name}.
        </p>
      ) : null}
      {misses.length ? (
        <p className="note miss">
          This posy misses {misses.length === 1 ? 'one rule' : `${misses.length} rules`}:{' '}
          {misses.map((c) => c.t.toLowerCase()).join('; ')}. Details in the method below.
        </p>
      ) : null}
    </section>
  )
}
