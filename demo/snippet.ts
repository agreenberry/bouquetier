import type { BloomOptions, Size } from '../src/index.ts'

/** The order options are written in: what it is, then what grows, then how it grows. */
const ORDER: (keyof BloomOptions)[] = [
  'layout', 'corners', 'edge', 'symmetric', 'shape', 'flowers', 'palette', 'greens',
  'greenery', 'density', 'wildness', 'overlap', 'reach', 'size', 'seed', 'grow',
]

const DEFAULTS: BloomOptions = {
  layout: 'frame', corners: ['tl', 'br'], edge: 'bottom', symmetric: false, shape: 'rect',
  palette: 'meadow', greens: 'garden', greenery: 0.5, density: 0.5, wildness: 0.4,
  overlap: 20, reach: 110, size: 1, grow: 'visible',
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Only the options someone would have to write: no defaults, nothing for another layout, no empty flower list. */
export function withoutDefaults(o: BloomOptions): BloomOptions {
  const layout = o.layout ?? 'frame'
  const out: Record<string, unknown> = {}
  for (const k of ORDER) {
    const v = o[k]
    if (v === undefined || same(v, DEFAULTS[k])) continue
    if (k === 'corners' && layout !== 'corners') continue
    if (k === 'edge' && layout !== 'edge') continue
    if (k === 'symmetric' && layout !== 'crescent') continue
    if (k === 'flowers' && Array.isArray(v) && v.length === 0) continue
    out[k] = v
  }
  return out as BloomOptions
}

const str = (s: string) => (s.includes("'") ? JSON.stringify(s) : `'${s}'`)

function literal(v: unknown): string {
  if (typeof v === 'string') return str(v)
  if (Array.isArray(v)) return `[${v.map(literal).join(', ')}]`
  if (v && typeof v === 'object') return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${literal(x)}`).join(', ')} }`
  return String(v)
}

/** `{\n  key: value,\n}`, or `{}` when there is nothing to write. */
function objectLiteral(o: BloomOptions): string {
  const entries = Object.entries(withoutDefaults(o))
  if (!entries.length) return '{}'
  return `{\n${entries.map(([k, v]) => `  ${k}: ${literal(v)},\n`).join('')}}`
}

export function jsSnippet(o: BloomOptions): string {
  const obj = objectLiteral(o)
  const args = obj === '{}' ? '' : `, ${obj}`
  return `import { bloom } from 'bouquetier'\n\nbloom(document.querySelector('.card')!${args})\n`
}

function prop(k: string, v: unknown): string {
  if (v === true) return k
  if (typeof v === 'string' && !v.includes('"')) return `${k}="${v}"`
  return `${k}={${literal(v)}}`
}

export function reactSnippet(o: BloomOptions): string {
  const head = `import { Bloom } from 'bouquetier/react'\n\n`
  const props = Object.entries(withoutDefaults(o)).map(([k, v]) => prop(k, v))
  if (!props.length) return `${head}<Bloom className="card">…</Bloom>\n`
  return `${head}<Bloom\n${[...props, 'className="card"'].map((p) => `  ${p}\n`).join('')}>\n  …\n</Bloom>\n`
}

export function staticSnippet(o: BloomOptions, size: Size): string {
  const w = Math.round(size.width), h = Math.round(size.height)
  return `import { toSVG } from 'bouquetier/static'\n\nconst svg = toSVG(${objectLiteral(o)}, { width: ${w}, height: ${h} })\n`
}
