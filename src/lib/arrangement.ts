/* Shape envelopes, flush recipes, and display names. */
import { D2R } from './geometry'
import type { FanShape, FlushRecipe, Point } from './types'

/* ---------- arrangement ---------- */
const B: Point = { x: 320, y: 612 }

function dome(
  D: number,
  R: number,
): { near: (t: number) => number; env: (t: number) => number } {
  const cut = (t: number): [number, number] => {
    const s = D * Math.sin(Math.abs(t) * D2R)
    const c = D * Math.cos(t * D2R)
    return s >= R ? [c, c] : [c - Math.sqrt(R * R - s * s), c + Math.sqrt(R * R - s * s)]
  }
  return { near: (t: number) => cut(t)[0], env: (t: number) => cut(t)[1] }
}

const SHAPES: Record<string, FanShape> = {
  posy: {
    kind: 'fan',
    label: 'Round posy',
    a: [-54, 54],
    ...dome(235, 200),
    focal: { t: 0, f: 0.45 },
    greenReach: [0.92, 1.12],
  },
  hogarth: {
    kind: 'fan',
    label: 'Asymmetric',
    a: [-32, 72],
    env: (t: number) => (t < 0 ? 330 + 130 * (-t / 32) : 330 - 80 * (t / 72)),
    focal: { t: 9, f: 0.52 },
  },
  spray: {
    kind: 'fan',
    label: 'Tall spray',
    a: [-17, 17],
    near: () => 80,
    env: (t: number) => 545 - 6 * Math.abs(t),
    focal: { t: 0, f: 0.34 },
    stand: { x: 0.6, y: 1.35 },
    greenReach: [0.8, 1.05],
  },
}

const FLUSH: Record<string, FlushRecipe> = {
  sprig: {
    label: 'Sprig',
    focal: [1],
    sec: [[3]],
    line: 1,
    filler: 1,
    accent: 3,
    green: 3,
    scale: 0.78,
    reach: 0.55,
  },
  light: {
    label: 'Light',
    focal: [1],
    sec: [[3]],
    line: 3,
    filler: 3,
    accent: 3,
    green: 5,
    scale: 0.9,
  },
  full: {
    label: 'Full',
    focal: [2],
    sec: [[3, 3], [5]],
    line: 3,
    filler: 7,
    accent: 7,
    green: 9,
    scale: 1,
    wisps: 7,
    drapes: 2,
  },
  heavy: {
    label: 'Heavy',
    focal: [4],
    wisps: 7,
    drapes: 2,
    sec: [[5, 3], [3, 5]],
    line: 5,
    filler: 7,
    accent: 7,
    green: 9,
    scale: 1.05,
    bloom: 0.86,
  },
}

const MAIN_K = 0.94

const NAMES: Record<string, string> = {
  peony: 'Peony',
  ranunculus: 'Ranunculus',
  anemone: 'Anemone',
  cosmos: 'Cosmos',
  daisy: 'Daisy',
  tulip: 'Tulip',
  larkspur: 'Larkspur spire',
  veronica: 'Veronica spire',
  breath: "Baby's breath",
  yarrow: 'Yarrow',
  berries: 'Berries',
  buds: 'Buds',
  forgetme: 'Forget-me-nots',
  tiny: 'tiny blooms',
  sprays: 'Flower sprays',
  leaves: 'leaf sprigs',
  fern: 'Fern',
  eucalyptus: 'Eucalyptus',
  willow: 'Willow',
}

export { B, SHAPES, FLUSH, NAMES, MAIN_K, dome }
