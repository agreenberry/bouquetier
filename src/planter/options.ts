import { freshSeed } from '../rng'
import { GREEN_SETS, greenVars, isColor, type GreenToken } from '../greens'
import { shapeError } from './outline'
import type { ArtMeta, BloomKind, BloomOptions, Corner, FillerKind, FlowerSpec, GreenKind, Kind } from '../types'

export type Resolved = Required<Omit<BloomOptions, 'flowers' | 'palette' | 'greens' | 'corners' | 'edge'>> & {
  corners: Corner[]
  edge: 'top' | 'right' | 'bottom' | 'left'
  palette: string[]
  /** null: the garden set, already the CSS fallback */
  greens: Record<GreenToken, string> | null
  mix: {
    blooms: { kind: BloomKind; color?: string; weight: number }[]
    greens: GreenKind[]
    fillers: { kind: FillerKind; color?: string }[]
  }
}

export const PALETTES: Record<'meadow' | 'blush' | 'dusk' | 'sorbet', string[]> = {
  meadow: ['#9fb4d8', '#e8a242', '#e2a0a8', '#e0743f'],
  blush: ['#d9879a', '#eab2b8', '#b6a8d4', '#f3c9c4'],
  dusk: ['#9fb4d8', '#c3cce6', '#a99bd6', '#f0d58c'],
  sorbet: ['#e0743f', '#d4654a', '#eda55a', '#e2a0a8'],
}

const BLOOMS: BloomKind[] = ['tulip', 'rose', 'peony', 'cosmos', 'anemone', 'daisy', 'sweet pea', 'hyacinth', 'snapdragon']
const GREENS: GreenKind[] = ['fern', 'eucalyptus', 'olive', 'sprig', 'grass', 'tendril']
const FILLERS: FillerKind[] = ["baby's breath", "queen anne's lace", 'larkspur', 'buds']
const SPIKES = new Set<Kind>(['hyacinth', 'snapdragon'])

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Where option warnings go: `console.warn` by default; `bloom()` passes one that says each thing once. */
export type Warn = (message: string) => void
const consoleWarn: Warn = (m) => console.warn(m)

export function resolveOptions(o: BloomOptions | undefined, meta: ArtMeta[], warn: Warn = consoleWarn): Resolved {
  const opts = o ?? {}
  const has = new Set<string>()
  for (const m of meta) if (m.role === 'bloom' || m.role === 'greenery' || m.role === 'filler') has.add(m.kind)
  const bloomsAvail = BLOOMS.filter((k) => has.has(k))
  const greensAvail = GREENS.filter((k) => has.has(k))
  const fillersAvail = FILLERS.filter((k) => has.has(k))

  const skipped: string[] = []
  const blooms: Resolved['mix']['blooms'] = []
  const greens: GreenKind[] = []
  const fillers: Resolved['mix']['fillers'] = []
  for (const f of opts.flowers ?? ([] as FlowerSpec[])) {
    const kind = (typeof f === 'string' ? f : f?.kind) as Kind
    const color = typeof f === 'string' ? undefined : f?.color
    const known = BLOOMS.includes(kind as BloomKind) || GREENS.includes(kind as GreenKind) || FILLERS.includes(kind as FillerKind)
    if (!known || !has.has(kind)) {
      skipped.push(String(kind))
      continue
    }
    if (BLOOMS.includes(kind as BloomKind)) blooms.push({ kind: kind as BloomKind, color, weight: 1 })
    else if (GREENS.includes(kind as GreenKind)) greens.push(kind as GreenKind)
    else fillers.push({ kind: kind as FillerKind, color })
  }

  let palette = PALETTES.meadow
  const pal = opts.palette
  if (Array.isArray(pal)) {
    // only colour strings: an empty list or a stray value would paint flowers black
    const good = pal.filter((c) => typeof c === 'string' && c.trim() !== '')
    if (good.length) palette = good
    if (good.length < pal.length || !good.length) warn(`bouquetier: palette colours must be strings, using ${good.length ? 'the rest' : 'meadow'}`)
  } else if (pal !== undefined) {
    if (Object.hasOwn(PALETTES, pal)) palette = PALETTES[pal as keyof typeof PALETTES]
    else warn(`bouquetier: unknown palette "${pal}", using meadow`)
  }

  let greenSet: Resolved['greens'] = null
  const gr = typeof opts.greens === 'string' ? opts.greens.trim() : opts.greens
  if (gr !== undefined && gr !== 'garden') {
    if (Object.hasOwn(GREEN_SETS, gr)) greenSet = GREEN_SETS[gr as keyof typeof GREEN_SETS]
    else if (typeof gr === 'string' && isColor(gr)) greenSet = greenVars(gr)
    else warn(`bouquetier: unknown greens "${gr}", using garden`)
  }

  let shape = opts.shape ?? 'rect'
  const bad = shapeError(shape)
  if (bad) {
    warn(`bouquetier: unsupported shape path (${bad}); using rect`)
    shape = 'rect'
  }

  if (skipped.length) warn(`bouquetier: skipped unknown or unavailable flowers: ${skipped.join(', ')}`)

  let mix: Resolved['mix']
  if (!blooms.length && !greens.length && !fillers.length) {
    mix = {
      // spikes and tulips read best as accents, so they come up half as often
      blooms: bloomsAvail.map((kind) => ({ kind, weight: SPIKES.has(kind) || kind === 'tulip' ? 0.5 : 1 })),
      greens: greensAvail,
      fillers: fillersAvail.map((kind) => ({ kind })),
    }
  } else if (!greens.length && !fillers.length) {
    mix = { blooms, greens: greensAvail, fillers: fillersAvail.map((kind) => ({ kind })) }
  } else {
    mix = { blooms, greens, fillers }
  }

  const r: Resolved = {
    layout: opts.layout ?? 'frame',
    corners: opts.corners ?? ['tl', 'br'],
    edge: opts.edge ?? 'bottom',
    symmetric: opts.symmetric ?? false,
    shape,
    palette,
    greens: greenSet,
    density: clamp(opts.density ?? 0.5, 0, 1),
    wildness: clamp(opts.wildness ?? 0.4, 0, 1),
    greenery: clamp(opts.greenery ?? 0.5, 0, 1),
    overlap: Math.max(0, opts.overlap ?? 20),
    reach: Math.max(0, opts.reach ?? 110),
    size: clamp(opts.size ?? 1, 0.25, 4),
    seed: opts.seed ?? freshSeed(),
    grow: opts.grow ?? 'visible',
    mix,
  }
  return r
}
