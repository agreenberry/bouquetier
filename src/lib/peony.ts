/** Soft-wash peony: face for bouquets, stem study, and three-quarter side. */
import type { BloomColour } from './colour'
import { G, mix } from './colour'
import { f2 } from './geometry'
import {
  FACE_LAYERS,
  PETAL_PATH,
  SIDE_LAYERS,
  type PetalKey,
  type PetalLayer,
  type PetalRow,
} from './peony-layout'
import type { Rng } from './rng'

const LEAF = 'M0-2C16 4 20 28 6 58C2 66-4 60-10 46C-22 32-16 8 0-2Z'

function group(transform: string | undefined, inner: string): string {
  return transform ? `<g transform="${transform}">${inner}</g>` : inner
}

function petal(key: PetalKey, attrs: string): string {
  return `<path d="${PETAL_PATH[key]}" stroke="none" ${attrs}/>`
}

function place(row: PetalRow, rng: Rng): string {
  const [rot, x, y, sx, sy] = row
  const turn = f2(rot + rng.range(-3, 3))
  const nudge = rng.range(0.98, 1.02)
  const scx = sx * nudge
  const scy = sy * nudge
  const scale = Math.abs(scx - scy) < 0.001 ? f2(scx) : `${f2(scx)} ${f2(scy)}`
  const shift = x || y ? ` translate(${f2(x)} ${f2(y)})` : ''
  return `rotate(${turn})${shift} scale(${scale})`
}

function stamens(scale: number): string {
  const transform = scale === 1 ? '' : ` transform="scale(${f2(scale)})"`
  return `<g${transform} stroke-linecap="round">
    <line x1="0" y1="0" x2="7" y2="0" stroke="#C9842A" stroke-width="1.15"/>
    <circle cx="7" cy="0" r="1.15" fill="#F8E7A0"/>
    <line x1="0" y1="0" x2="8.2" y2="3" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="8.2" cy="3" r="1.4" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="7.9" y2="6.8" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="7.9" cy="6.8" r="1.65" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="4.8" y2="12.9" stroke="#C9842A" stroke-width="1.15"/>
    <circle cx="4.8" cy="12.9" r="1.4" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="-5" y2="9.1" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="-5" cy="9.1" r="1.4" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="-11.7" y2="7.4" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="-11.7" cy="7.4" r="1.15" fill="#F8E7A0"/>
    <line x1="0" y1="0" x2="-9.6" y2="-7.3" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="-9.6" cy="-7.3" r="1.4" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="-7.4" y2="-11.7" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="-7.4" cy="-11.7" r="1.65" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="3" y2="-10" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="3" cy="-10" r="1.65" fill="#F4D57E"/>
    <line x1="0" y1="0" x2="9.9" y2="-9.7" stroke="#EFA33E" stroke-width="1.15"/>
    <circle cx="9.9" cy="-9.7" r="1.4" fill="#F4D57E"/>
    <circle r="3.6" fill="#E8B23C"/>
    <circle r="1.8" fill="#F8E7A0"/>
  </g>`
}

function draw(layers: PetalLayer[], colour: string, rng: Rng): string {
  const built = layers.map((layer) => ({
    ...layer,
    placed: layer.rows.map((row) => ({ row, tr: place(row, rng) })),
  }))
  const white = built
    .map((layer) =>
      group(
        layer.at,
        layer.placed.map((p) => group(p.tr, petal(p.row[5], 'fill="#fff"'))).join(''),
      ),
    )
    .join('')
  const paint = built
    .map((layer) => {
      const petals = layer.placed
        .map((p) => {
          const key = p.row[5]
          const fill = mix(colour, '#FFFFFF', p.row[6])
          const body = petal(key, `fill="${fill}" fill-opacity="${p.row[7]}"`)
          const wash = p.row[8]
            ? petal(key, `fill="${colour}" fill-opacity="${p.row[8]}" transform="scale(0.56)"`)
            : ''
          return group(p.tr, body + wash)
        })
        .join('')
      return group(layer.at, petals + (layer.stamens ? stamens(layer.stamens) : ''))
    })
    .join('')
  return `<g fill="#fff">${white}</g>${paint}`
}

function leaflet(transform: string, fill: string): string {
  return `<g transform="${transform}"><path d="${LEAF}" fill="#fff"/><path d="${LEAF}" fill="${fill}" fill-opacity="0.9"/><path d="M0 0L2 50" stroke="${G.stem}" stroke-width="0.8" fill="none" opacity="0.5"/></g>`
}

function compound(origin: string, angle: number, scale: number): string {
  return `<g transform="translate(${origin}) rotate(${angle}) scale(${scale})"><path d="M0 0L0 34" fill="none" stroke="${G.fern}" stroke-width="1.5" stroke-linecap="round"/><g transform="translate(0 34)">${leaflet('rotate(-42) scale(0.82)', mix(G.fern, G.stem, 0.35))}${leaflet('rotate(-6) translate(0 4) scale(1.02)', G.fern)}${leaflet('rotate(34) scale(0.88)', mix(G.fern, G.sage, 0.28))}</g></g>`
}

export function peonyFace(R: number, colour: BloomColour, rng: Rng): string {
  return group(`scale(${f2(R / 96)})`, draw(FACE_LAYERS, colour.hex, rng))
}

export function peonyOnStem(colour: BloomColour, rng: Rng): string {
  const bloom = group('translate(156 108) rotate(-18) scale(0.62 0.5)', draw(FACE_LAYERS, colour.hex, rng))
  return [
    compound('150.3 191.9', -145, 1),
    compound('148 218.8', 142, 0.95),
    compound('146.7 237.7', -152, 0.72),
    `<path d="M150 132C158 190 136 240 152 328" fill="none" stroke="${G.fern}" stroke-width="2.3" stroke-linecap="round"/>`,
    bloom,
  ].join('')
}

export function peonySide(colour: BloomColour, rng: Rng): string {
  const bloom = group('translate(140 196) rotate(-12) scale(0.92)', draw(SIDE_LAYERS, colour.hex, rng))
  return `<path d="M140 228L140 308" fill="none" stroke="${G.fern}" stroke-width="2.4" stroke-linecap="round"/>${bloom}`
}
