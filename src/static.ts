import type { BloomOptions, Size } from './types.js'
import { library } from './art/library.js'
import { freshSeed } from './rng.js'
import { plant } from './planter/plant.js'
import { renderGarden } from './planter/render.js'
import { setCustom } from './planter/outline.js'
import { custom } from './planter/path.js'
import { GROW_CSS, TONE_CSS } from './style.js'

setCustom(custom)

let symbolMap: Map<string, string> | undefined

/** Each `<symbol id="X" …>…</symbol>` of the library, keyed by id (built once). */
function symbolsById(): Map<string, string> {
  if (!symbolMap) {
    symbolMap = new Map()
    for (const m of library.symbols.matchAll(/<symbol\b[^>]*?\bid="([^"]+)"[^>]*>[\s\S]*?<\/symbol>/g)) symbolMap.set(m[1], m[0])
  }
  return symbolMap
}

function shortHash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

const num = (n: number) => String(Number.isFinite(n) ? +n.toFixed(2) : 0)

/**
 * A standalone SVG string of the frame: for build-time or server rendering. Deterministic for a given seed.
 *
 * The garland grows outside the box, so there are two ways to use the result:
 * - inline overlay (default, bleed 0): put it in the element with `position:absolute; inset:0; overflow:visible`;
 * - standalone file, `<img>` or CSS background: pass `bleed` (`true` = just enough for the reach) so the viewBox
 *   is `-b -b w+2b h+2b`, and offset the image by `b` px on each side so the box lines up.
 */
export function toSVG(options: BloomOptions | undefined, size: Size, opts: { animate?: boolean; id?: string; bleed?: number | true } = {}): string {
  const animate = opts.animate ?? false
  const seed = options?.seed ?? freshSeed()
  const w = size.width, h = size.height
  const empty = !(w > 0) || !(h > 0)
  const garden = plant({ ...options, seed }, size, library.meta)
  const bleed = opts.bleed === true ? Math.ceil(garden.options.reach * garden.options.size + 40) : Math.max(0, opts.bleed || 0)
  const b = Number.isFinite(bleed) ? bleed : 0
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${num(-b)} ${num(-b)} ${num(w + 2 * b)} ${num(h + 2 * b)}" width="${num(w + 2 * b)}" height="${num(h + 2 * b)}" overflow="visible" aria-hidden="true">`
  if (empty) return head + '</svg>'
  const id = opts.id ?? 'bqs-' + shortHash(`${seed}:${w}x${h}`)
  const { defs, body } = renderGarden(garden, library.meta, { id, animate })
  const all = symbolsById()
  const used = new Set([...body.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]))
  let syms = ''
  for (const k of used) syms += all.get(k) ?? ''
  const css = TONE_CSS + (animate ? GROW_CSS : '')
  return `${head}<style>${css}</style><defs>${syms}${defs}</defs>${body}</svg>`
}
