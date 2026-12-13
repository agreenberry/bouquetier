export type Rng = {
  r: () => number
  range: (a: number, b: number) => number
  int: (a: number, b: number) => number
  pick: <T>(a: T[]) => T
  chance: (p: number) => boolean
  weighted: <T>(items: T[], w: number[]) => T
}

export function hashStr(s: string): number {
  let h = 1779033703 ^ s.length
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return h >>> 0
}

export function mulberry32(a: number): () => number {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rngFrom(seed: string): Rng {
  const f = mulberry32(hashStr(seed))
  return {
    r: f,
    range: (a, b) => a + (b - a) * f(),
    int: (a, b) => Math.floor(a + (b - a + 1) * f()),
    pick: (a) => a[Math.floor(f() * a.length)],
    chance: (p) => f() < p,
    weighted: (items, w) => {
      let t = w.reduce((s, x) => s + x, 0)
      let x = f() * t
      for (let i = 0; i < items.length; i++) {
        x -= w[i]
        if (x <= 0) return items[i]
      }
      return items[items.length - 1]
    },
  }
}

export const WORDS = [
  'meadow',
  'larkspur',
  'tussie',
  'sprig',
  'bower',
  'hedgerow',
  'orchard',
  'thistle',
  'clover',
  'sorrel',
  'primrose',
  'foxglove',
  'bramble',
  'posy',
  'nosegay',
  'garland',
  'herbarium',
  'dewfall',
]

export function freshSeed(r: () => number = Math.random): string {
  return WORDS[Math.floor(r() * WORDS.length)] + '-' + (100 + Math.floor(r() * 900))
}
