import type { Scheme } from '../lib/colour'

type Props = {
  scheme: Scheme
  shares: Record<string, number>
}

export function ColourBalance({ scheme, shares }: Props) {
  const pct = (k: string) => Math.round(shares[k] * 100)
  const segs: [string, string, number][] = [
    ['Key', scheme.key.hex, pct('key')],
    ['Support', scheme.support.hex, pct('support')],
    ['Accent', scheme.accent.hex, pct('accent')],
    ['Neutral', 'var(--rule)', pct('neutral')],
  ]
  return (
    <section className="box balance" id="balance" aria-label="Colour balance">
      <p className="lbl">Colour balance by bloom area · aim 60 · 30 · 10</p>
      <div
        className="bar"
        role="img"
        aria-label={segs.map((s) => `${s[0]} ${s[2]}%`).join(', ')}
      >
        {segs.map((s) => (
          <i key={s[0]} style={{ width: `${s[2]}%`, background: s[1] }} />
        ))}
      </div>
      <div className="barlegend">
        {segs.map((s) => (
          <span key={s[0]}>
            <span className="sw" style={{ background: s[1] }} />
            {s[0]} {s[2]}%
          </span>
        ))}
      </div>
    </section>
  )
}
