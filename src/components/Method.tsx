import type { RuleCheck } from '../lib/types'

const RULE_KEY = (t: string): string | null =>
  t.startsWith('Odd')
    ? 'odd'
    : t.startsWith('No banned')
      ? 'pairs'
      : t.startsWith('Largest')
        ? 'size'
        : t.startsWith('Line')
          ? 'order'
          : t.startsWith('Accent')
            ? 'ratio'
            : t.startsWith('Focal') || t.startsWith('Main')
              ? 'focal'
              : t.startsWith('Left') || t.startsWith('Balanced')
                ? 'balance'
                : t.startsWith('Pointing')
                  ? 'sky'
                  : null

type Live = { ok: boolean; t: string; v: string }

function livesFor(checks: RuleCheck[], rule: string): Live[] {
  return checks.filter((c) => RULE_KEY(c.t) === rule)
}

function LiveSpans({ items }: { items: Live[] }) {
  return (
    <span className="live">
      {items.map((c) => (
        <span key={c.t + c.v} className={c.ok ? 'ok' : 'no'} title={c.t}>
          <span aria-label={`${c.ok ? 'passes' : 'misses'} on this posy`}>
            {c.ok ? '✓' : '✗'}
          </span>{' '}
          {c.v}
        </span>
      ))}
    </span>
  )
}

type Props = { checks: RuleCheck[] }

export function Method({ checks }: Props) {
  return (
    <section className="box">
      <h2>The method</h2>
      <ul className="method">
        <li data-rule="order">
          <b>Order of placement.</b> Greenery sets the outline, line flowers set height and width,
          the focal bloom goes in at the visual centre, secondary blooms ring it, filler softens the
          gaps, then small sprigs are tucked into any space still showing, accents go in last.{' '}
          <LiveSpans items={livesFor(checks, 'order')} />
        </li>
        <li data-rule="odd">
          <b>Odd numbers.</b> Every variety comes in ones, threes, fives or sevens, except the focal
          group, which is built for depth instead. <LiveSpans items={livesFor(checks, 'odd')} />
        </li>
        <li data-rule="focal">
          <b>The focal group.</b> Light: the main bloom and one small one. Full: the main bloom, a
          partner about three-quarters its size below it on one side, and one small one lower on the
          other side, drawn in close to the group but never directly underneath. The three make a
          loose triangle: no corner sharper than 30° or wider than 115°. Heavy: the main bloom, two
          full-size partners (one set well apart), two small ones placed diagonally (one high, and
          one in a consistent pocket just out from the main bloom and a little below it, above the
          far partner so it stays in view), and a third smaller one just under the main bloom to fill
          the gap between the lower partners. Small blooms are tucked behind the main one, a shade
          deeper, peeking out. <LiveSpans items={livesFor(checks, 'focal')} />
        </li>
        <li>
          <b>Round means round.</b> The round posy fills a dome that sits on its stems, rather than
          fanning out from the ribbon. Greenery tips may poke just past the dome&apos;s edge.
        </li>
        <li data-rule="balance">
          <b>Balance.</b> The focal group is centred on the main bloom&apos;s line. Each secondary
          bloom, accent and filler then goes wherever it best evens out the weight left and right, so
          neither side is left bare. <LiveSpans items={livesFor(checks, 'balance')} />
        </li>
        <li data-rule="size">
          <b>Size steps down outward.</b> The largest bloom sits lowest and most central; line
          flowers and accents work the edges. <LiveSpans items={livesFor(checks, 'size')} />
        </li>
        <li data-rule="ratio">
          <b>60 · 30 · 10.</b> The key colour leads, a supporting colour follows, an accent stays near
          a tenth. White and green are neutrals. <LiveSpans items={livesFor(checks, 'ratio')} />
        </li>
        <li>
          <b>Harmony on the wheel.</b> Hues are read from the palette&apos;s hex values: analogous
          within 60–95°, split-complement 105–145°, complement 145° and beyond, triadic near 120°.
        </li>
        <li data-rule="pairs">
          <b>Banned pairs.</b> Poppy with Cosmos, Poppy with Crimson bud, Marigold with Crimson bud.{' '}
          <LiveSpans items={livesFor(checks, 'pairs')} />
        </li>
        <li>
          <b>Parts coloured separately.</b> Petals vary in tint inside a bloom, centres contrast,
          lines take the deeper shade of the part they border.
        </li>
        <li data-rule="sky">
          <b>Flowers point to the sky.</b> Heads tilt with their stems; no leaf points more than 95°
          from upright. <LiveSpans items={livesFor(checks, 'sky')} />
        </li>
      </ul>
    </section>
  )
}
