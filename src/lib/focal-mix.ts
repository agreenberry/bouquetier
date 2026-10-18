/* Split focal stems evenly. Extras exist only to reach the next multiple. */
import { B } from './arrangement'
import { entriesIn } from './catalog'
import type { BloomColour } from './colour'
import { HEADS } from './forms'
import { D2R } from './geometry'
import { rngFrom, type Rng } from './rng'
import type { Item } from './types'

const FOCAL_IDS: readonly string[] = entriesIn('focal').map((entry) => entry.id)

const burned = new WeakMap<object, string>()

function isFocalId(id: string): boolean {
  return FOCAL_IDS.includes(id)
}

export function extraFocalSpecies(primary: string, extra?: readonly string[]): string[] {
  const seen = new Set<string>([primary])
  const out: string[] = []
  for (const id of extra ?? []) {
    if (!isFocalId(id) || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

/** Forms for every focal stem, primary first. Null when nothing is added. */
export function planFocalMix(
  baseCount: number,
  primary: string,
  extra?: readonly string[],
): string[] | null {
  if (baseCount < 1) return null
  const species = [primary, ...extraFocalSpecies(primary, extra)]
  const n = species.length
  if (n < 2) return null
  const total = baseCount + ((n - (baseCount % n)) % n)
  const each = total / n
  const forms = new Array<string>(total)
  for (let s = 0; s < n; s++) {
    for (let k = 0; k < each; k++) forms[s + k * n] = species[s]
  }
  return forms
}

/** Reassign existing focal stems. Returned forms still need a stem each. */
export function retagFocalForms<T extends { role: string; form: string }>(
  stems: T[],
  primary: string,
  extra: readonly string[] | undefined,
): string[] {
  const focals = stems.filter((stem) => stem.role === 'focal')
  const forms = planFocalMix(focals.length, primary, extra)
  if (!forms) return []
  focals.forEach((stem, i) => {
    if (stem.form !== forms[i]) burned.set(stem, stem.form)
    stem.form = forms[i]
  })
  return forms.slice(focals.length)
}

/** Draw the mixed head. The original species still consumes the shared rng. */
export function mixedHead(
  stem: object,
  form: string,
  R: number,
  col: BloomColour,
  rng: Rng,
  forkSeed: string,
): string {
  const draw = HEADS[form]
  if (!draw) return ''
  const base = burned.get(stem)
  const burn = base && base !== form ? HEADS[base] : undefined
  if (burn) {
    burn(R, col, rng)
    return draw(R, col, rngFrom(forkSeed))
  }
  return draw(R, col, rng)
}

function openSpot(
  items: Item[],
  originX: number,
  originY: number,
  hostR: number,
  radius: number,
  index: number,
): { x: number; y: number } {
  const focals = items.filter((it) => it.role === 'focal')
  let best: { x: number; y: number; score: number } | null = null
  for (let k = 0; k < 20; k++) {
    const ang = index * 2.399963 + k * 0.7
    const dist = (hostR + radius) * (0.78 + (k % 4) * 0.08)
    const x = originX + Math.cos(ang) * dist
    const y = originY + Math.sin(ang) * dist * 0.8
    const gap = focals.reduce((min, it) => {
      const other = it.R ?? hostR
      return Math.min(min, Math.hypot(it.x - x, it.y - y) / (other + radius))
    }, Infinity)
    const score = Math.min(gap, 1.15) - dist / (hostR + radius) * 0.05
    if (!best || score > best.score) best = { x, y, score }
  }
  return { x: best!.x, y: best!.y }
}

export function bouquetExtraFocal(items: Item[], form: string, index: number): Item {
  const main = items.find((it) => it.role === 'focal')!
  const hostR = main.R ?? 40
  const R = hostR * 0.74
  const spot = openSpot(items, main.x, main.y, hostR, R, index)
  return {
    role: 'focal',
    form,
    x: spot.x,
    y: spot.y,
    th: Math.atan2(spot.x - B.x, B.y - spot.y) / D2R,
    rho: Math.hypot(spot.x - B.x, B.y - spot.y),
    R,
    col: main.col,
    fam: 'key',
    z: 3.4,
    back: true,
    tag: 'mix',
  }
}

type GarlandSpot = { x: number; y: number; sx: number; sy: number; u: number }

export function garlandExtraFocal<
  T extends {
    role: string
    form: string
    x: number
    y: number
    sx: number
    sy: number
    u: number
    outward: number
    R: number
  },
>(
  blooms: T[],
  form: string,
  index: number,
  at: (u: number, lean: number, length: number) => GarlandSpot,
): T {
  const host = blooms.find((bloom) => bloom.role === 'focal')!
  const span = Math.max(28, Math.hypot(host.x - host.sx, host.y - host.sy))
  const step = 1 + (index % 6)
  const du = 0.017 * step * (index % 2 === 0 ? 1 : -1)
  const lean = host.outward + (index % 2 === 0 ? 12 : -12)
  const spot = at(host.u + du, lean, span * 0.92)
  return {
    ...host,
    ...spot,
    role: 'focal',
    form,
    outward: lean,
    R: host.R * 0.9,
  }
}
