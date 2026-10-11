import type { Rng } from './rng'

export const INK = '#2B3046'

export type BloomColour = {
  id: string
  name: string
  hex: string
  deep?: string
  w?: number
}

export function hx(h: string): number[] {
  h = h.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16))
}

export function toHex(c: number[]): string {
  return (
    '#' +
    c
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

export function mix(a: string, b: string, t: number): string {
  const A = hx(a)
  const B = hx(b)
  return toHex(A.map((v, i) => v + (B[i] - v) * t))
}

export function hue(h: string): number | null {
  const [r, g, b] = hx(h).map((v) => v / 255)
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const d = mx - mn
  if (d < 0.02) return null
  let H: number
  if (mx === r) H = ((g - b) / d) % 6
  else if (mx === g) H = (b - r) / d + 2
  else H = (r - g) / d + 4
  H *= 60
  return H < 0 ? H + 360 : H
}

export function hueDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

export const BLOOMS: BloomColour[] = [
  { id: 'delphinium', name: 'Delphinium', hex: '#8BA0D2', deep: '#4E66A3', w: 2.2 },
  { id: 'larkspur', name: 'Larkspur', hex: '#B7A9D9', w: 1 },
  { id: 'cosmos', name: 'Cosmos', hex: '#E58FA6', deep: '#B5476A', w: 1.2 },
  { id: 'blush', name: 'Blush', hex: '#F3C3C4', w: 1 },
  { id: 'poppy', name: 'Poppy', hex: '#E2683F', deep: '#B04A2C', w: 0.8 },
  { id: 'marigold', name: 'Marigold', hex: '#EFA33E', w: 0.8 },
  { id: 'butter', name: 'Butter', hex: '#F4D57E', w: 0.8 },
  { id: 'crimson', name: 'Crimson bud', hex: '#A3303E', w: 0.6 },
]

export const WHITE: BloomColour = {
  id: 'white',
  name: 'Petal white',
  hex: '#FFFFFF',
  deep: '#9AA6C0',
}

export const G = { sage: '#A3B48A', fern: '#6E8A5A', stem: '#34503D' }

export function deepOf(c: BloomColour): string {
  return c.deep || mix(c.hex, INK, 0.42)
}

/** Banned pairs. Poppy with Cosmos, Poppy with Crimson bud, Marigold with Crimson bud. */
export const CLASH: [string, string][] = [
  ['poppy', 'cosmos'],
  ['poppy', 'crimson'],
  ['marigold', 'crimson'],
]

export function clashes(a: BloomColour, b: BloomColour): boolean {
  const x = a.id.split('-')[0]
  const y = b.id.split('-')[0]
  return CLASH.some(([p, q]) => (x === p && y === q) || (x === q && y === p))
}

/**
 * Harmony on the wheel. Hues are read from the palette's hex values:
 * analogous within 60–95°, split-complement 105–145°, complement 145° and beyond, triadic near 120°.
 */
export const HARMONIES = {
  any: 'Any',
  analogous: 'Analogous',
  complementary: 'Complementary',
  split: 'Split-complementary',
  triadic: 'Triadic',
  mono: 'Monochrome',
} as const

export type HarmonyId = keyof typeof HARMONIES

export type Scheme = {
  harmony: Exclude<HarmonyId, 'any'> | string
  key: BloomColour
  keyLight: BloomColour
  support: BloomColour
  accent: BloomColour
  note: string
}

export function buildScheme(rng: Rng, harmony: string, keyId: string): Scheme {
  const key =
    keyId !== 'any'
      ? BLOOMS.find((b) => b.id === keyId)!
      : rng.weighted(
          BLOOMS,
          BLOOMS.map((b) => b.w!),
        )
  if (harmony === 'any')
    harmony = rng.weighted(
      ['analogous', 'complementary', 'split', 'triadic', 'mono'],
      [3, 3, 2, 1.5, 1],
    )
  const hk = hue(key.hex)!
  const others = BLOOMS.filter((b) => b !== key && !clashes(b, key)).map((b) => ({
    b,
    d: hueDist(hk, hue(b.hex)!),
  }))
  const tint: BloomColour = {
    id: key.id + '-light',
    name: key.name + ', light',
    hex: mix(key.hex, '#FFFFFF', 0.45),
    deep: deepOf(key),
  }
  const shade: BloomColour = {
    id: key.id + '-deep',
    name: key.name + ', deep',
    hex: deepOf(key),
    deep: mix(deepOf(key), INK, 0.4),
  }
  let support: BloomColour
  let accent: BloomColour
  let note = ''
  if (harmony === 'mono') {
    support = tint
    accent = shade
    note =
      'One hue at three values: the key, a light tint and a deep shade. White and green carry the rest.'
  } else {
    const near = others
      .filter((o) => o.d <= 60)
      .sort((a, b) => a.d - b.d)
      .map((o) => o.b)
    if (near.length) support = rng.pick(near.slice(0, 2))
    else {
      support = tint
      note = `Nothing in the palette sits within 60° of ${key.name}, so a light tint of it supports. `
    }
    let pool = others.filter((o) => o.b !== support && !clashes(o.b, support))
    if (harmony === 'analogous') pool = pool.filter((o) => o.d > 20 && o.d <= 95)
    if (harmony === 'complementary') pool = pool.filter((o) => o.d >= 145)
    if (harmony === 'split') pool = pool.filter((o) => o.d >= 105 && o.d < 145)
    if (harmony === 'triadic') pool = pool.filter((o) => Math.abs(o.d - 120) <= 40)
    if (pool.length) accent = rng.pick(pool).b
    else {
      accent = { id: 'fern-accent', name: 'Fern green', hex: '#6E8A5A', deep: '#34503D' }
      note += `The meadow palette has no ${HARMONIES[harmony as HarmonyId].toLowerCase()} partner for ${key.name}. Its true opposite is green, so the accents are green and the foliage carries the contrast.`
    }
  }
  return {
    harmony,
    key,
    keyLight: {
      ...key,
      id: key.id + '-soft',
      name: key.name + ', soft',
      hex: mix(key.hex, '#FFFFFF', 0.22),
    },
    support,
    accent,
    note,
  }
}
