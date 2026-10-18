import { BLOOMS, G, type BloomColour } from './colour'
import { d } from './geometry'
import { accentHead, filler, greenery, HEADS, leafSprig, spike, wisp } from './forms'
import { peonyFace, peonyOnStem, peonySide } from './peony'
import { rngFrom } from './rng'
import type { CatalogId } from './catalog'
import type { Point } from './types'

const SEED = 'catalog'

type Curve = { b0: Point; c0: Point; end: Point }

const longCurve: Curve = {
  b0: { x: 0, y: 72 },
  c0: { x: 10, y: 6 },
  end: { x: -2, y: -78 },
}

const shortCurve: Curve = {
  b0: { x: 0, y: 36 },
  c0: { x: 6, y: 0 },
  end: { x: 0, y: -44 },
}

function cosmosColour(): BloomColour {
  const found = BLOOMS.find((bloom) => bloom.id === 'cosmos')
  if (!found) throw new Error('Cosmos is missing from the meadow palette')
  return found
}

const cosmos = cosmosColour()

function frame(inner: string, viewBox: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true">${inner}</svg>`
}

function curvePath(curve: Curve): string {
  return `<path d="${d`M${curve.b0.x} ${curve.b0.y}Q${curve.c0.x} ${curve.c0.y} ${curve.end.x} ${curve.end.y}`}" fill="none" stroke="${G.fern}" stroke-width="0.95" stroke-linecap="round"/>`
}

function onStem(bloom: string, seat: number): string {
  const curve: Curve = {
    b0: { x: 2, y: 128 },
    c0: { x: 16, y: 52 },
    end: { x: 0, y: 0 },
  }
  const top = -seat - 78
  return frame(
    curvePath(curve) + `<g transform="translate(0 ${-seat})">${bloom}</g>`,
    `-110 ${top} 220 ${128 - top + 16}`,
  )
}

function fresh() {
  return rngFrom(SEED)
}

export function flowerViews(id: CatalogId): { bloom: string; stem: string; side?: string } {
  switch (id) {
    case 'peony':
      return {
        bloom: frame(peonyFace(48, cosmos, fresh()), '-72 -72 144 144'),
        stem: frame(peonyOnStem(cosmos, fresh()), '0 0 280 340'),
        side: frame(peonySide(cosmos, fresh()), '24 48 232 276'),
      }
    case 'ranunculus':
    case 'anemone':
    case 'cosmos':
    case 'daisy':
    case 'tulip': {
      const head = () => HEADS[id](48, cosmos, fresh())
      const seat = id === 'tulip' ? 24 : 0
      return { bloom: frame(head(), '-72 -72 144 144'), stem: onStem(head(), seat) }
    }
    case 'larkspur':
    case 'veronica': {
      const florets = (curve: Curve) => spike(curve.b0, curve.c0, curve.end, 22, cosmos, fresh(), id)
      return {
        bloom: frame(florets(shortCurve), '-80 -70 160 130'),
        stem: frame(curvePath(longCurve) + florets(longCurve), '-88 -100 176 190'),
      }
    }
    case 'breath':
    case 'yarrow': {
      const colour = id === 'breath' ? null : cosmos
      const cluster = () => filler(0, 0, 34, colour, fresh(), id, 0)
      return { bloom: frame(cluster(), '-72 -72 144 120'), stem: onStem(cluster(), 0) }
    }
    case 'sprays': {
      const spray = (curve: Curve) => wisp(curve.b0, curve.c0, curve.end, 16, cosmos, fresh())
      return {
        bloom: frame(spray(shortCurve), '-80 -70 160 130'),
        stem: frame(spray(longCurve), '-96 -100 192 190'),
      }
    }
    case 'tiny': {
      const head = () => accentHead(18, cosmos, fresh(), 'forgetme')
      return { bloom: frame(head(), '-40 -40 80 80'), stem: onStem(head(), 0) }
    }
    case 'leaves': {
      const sprig = () => leafSprig(0, 0, 16, 0, fresh())
      return { bloom: frame(sprig(), '-46 -52 92 72'), stem: onStem(sprig(), 0) }
    }
    case 'berries':
    case 'buds':
    case 'forgetme': {
      const head = () => accentHead(26, cosmos, fresh(), id)
      return { bloom: frame(head(), '-52 -52 104 104'), stem: onStem(head(), 0) }
    }
    case 'fern':
    case 'eucalyptus':
    case 'willow': {
      const sprig = (curve: Curve) => greenery(curve.b0, curve.c0, curve.end, fresh(), id)
      return {
        bloom: frame(sprig(shortCurve), '-90 -70 180 130'),
        stem: frame(sprig(longCurve), '-96 -100 192 190'),
      }
    }
    default: {
      const unreachable: never = id
      return unreachable
    }
  }
}

const STEMMED_THUMB: ReadonlySet<CatalogId> = new Set([
  'larkspur',
  'veronica',
  'sprays',
  'fern',
  'eucalyptus',
  'willow',
])

export function specimenSvg(id: CatalogId): string {
  const views = flowerViews(id)
  return STEMMED_THUMB.has(id) ? views.stem : views.bloom
}
