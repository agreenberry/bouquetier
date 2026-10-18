import { BLOOMS, G, type BloomColour } from './colour'
import { d } from './geometry'
import { accentHead, filler, greenery, HEADS, leafSprig, spike, wisp } from './forms'
import { rngFrom } from './rng'
import type { CatalogId } from './catalog'
import type { Point } from './types'

const SEED = 'catalog'

function cosmosColour(): BloomColour {
  const found = BLOOMS.find((bloom) => bloom.id === 'cosmos')
  if (!found) throw new Error('Cosmos is missing from the meadow palette')
  return found
}

const cosmos = cosmosColour()

const stem = {
  b0: { x: 0, y: 72 } satisfies Point,
  c0: { x: 10, y: 6 } satisfies Point,
  end: { x: -2, y: -78 } satisfies Point,
}

function frame(inner: string, viewBox: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true">${inner}</svg>`
}

function stemPath(): string {
  return `<path d="${d`M${stem.b0.x} ${stem.b0.y}Q${stem.c0.x} ${stem.c0.y} ${stem.end.x} ${stem.end.y}`}" fill="none" stroke="${G.fern}" stroke-width="0.95" stroke-linecap="round"/>`
}

export function specimenSvg(id: CatalogId): string {
  const rng = rngFrom(SEED)
  switch (id) {
    case 'peony':
    case 'ranunculus':
    case 'anemone':
    case 'cosmos':
    case 'daisy':
    case 'tulip':
      return frame(HEADS[id](48, cosmos, rng), '-72 -72 144 144')
    case 'larkspur':
    case 'veronica':
      return frame(
        stemPath() + spike(stem.b0, stem.c0, stem.end, 22, cosmos, rng, id),
        '-88 -100 176 190',
      )
    case 'breath':
      return frame(filler(0, 0, 34, null, rng, 'breath', 0), '-72 -72 144 120')
    case 'yarrow':
      return frame(filler(0, 0, 34, cosmos, rng, 'yarrow', 0), '-72 -72 144 120')
    case 'sprays':
      return frame(wisp(stem.b0, stem.c0, stem.end, 16, cosmos, rng), '-96 -100 192 190')
    case 'tiny':
      return frame(accentHead(18, cosmos, rng, 'forgetme'), '-40 -40 80 80')
    case 'leaves':
      return frame(leafSprig(0, 0, 16, 0, rng), '-46 -52 92 72')
    case 'berries':
    case 'buds':
    case 'forgetme':
      return frame(accentHead(26, cosmos, rng, id), '-52 -52 104 104')
    case 'fern':
    case 'eucalyptus':
    case 'willow':
      return frame(greenery(stem.b0, stem.c0, stem.end, rng, id), '-96 -100 192 190')
    default: {
      const unreachable: never = id
      return unreachable
    }
  }
}
