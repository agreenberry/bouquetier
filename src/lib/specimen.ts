import { BLOOMS, WHITE, type BloomColour } from './colour'
import type { CatalogId } from './catalog'
import { anemoneFace, anemoneOnStem, anemoneSide } from './flowers/anemone'
import { berriesBloom, berriesOnStem, berriesSide } from './flowers/berries'
import { breathBloom, breathOnStem, breathSide } from './flowers/breath'
import { budsBloom, budsOnStem, budsSide } from './flowers/buds'
import { cosmosFace, cosmosOnStem, cosmosSide } from './flowers/cosmos'
import { daisyFace, daisyOnStem, daisySide } from './flowers/daisy'
import { eucalyptusFace, eucalyptusOnStem, eucalyptusSide } from './flowers/eucalyptus'
import { fernBloom, fernOnStem, fernSide } from './flowers/fern'
import { forgetmeBloom, forgetmeOnStem, forgetmeSide } from './flowers/forgetme'
import { larkspurBloom, larkspurOnStem, larkspurSide } from './flowers/larkspur'
import { leavesBloom, leavesOnStem, leavesSide } from './flowers/leaves'
import { peonyFace, peonyOnStem, peonySide } from './peony'
import { ranunculusFace, ranunculusOnStem, ranunculusSide } from './flowers/ranunculus'
import { spraysBloom, spraysOnStem, spraysSide } from './flowers/sprays'
import { tinyBloom, tinyOnStem, tinySide } from './flowers/tiny'
import { tulipFace, tulipOnStem, tulipSide } from './flowers/tulip'
import { veronicaBloom, veronicaOnStem, veronicaSide } from './flowers/veronica'
import { willowBloom, willowOnStem, willowSide } from './flowers/willow'
import { yarrowBloom, yarrowOnStem, yarrowSide } from './flowers/yarrow'
import { rngFrom } from './rng'

const SEED = 'catalog'

type Views = { bloom: string; stem: string; side: string }

function meadow(id: string): BloomColour {
  const found = BLOOMS.find((bloom) => bloom.id === id)
  if (!found) throw new Error(`${id} is missing from the meadow palette`)
  return found
}

const cosmos = meadow('cosmos')
const blush = meadow('blush')
const poppy = meadow('poppy')
const larkspur = meadow('larkspur')
const delphinium = meadow('delphinium')
const crimson = meadow('crimson')

function fresh() {
  return rngFrom(SEED)
}

function frame(inner: string, viewBox: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true">${inner}</svg>`
}

function views(parts: [string, string, string], boxes: [string, string, string]): Views {
  return {
    bloom: frame(parts[0], boxes[0]),
    stem: frame(parts[1], boxes[1]),
    side: frame(parts[2], boxes[2]),
  }
}

const FACE: [string, string, string] = ['-88 -88 176 176', '0 0 280 340', '0 0 280 340']
const PLATE: [string, string, string] = ['-120 -120 240 240', '0 0 280 340', '0 0 280 340']

export function flowerViews(id: CatalogId, colour?: BloomColour): Views {
  const dye = (fallback: BloomColour) => colour ?? fallback
  switch (id) {
    case 'peony':
      return views(
        [peonyFace(48, dye(cosmos), fresh()), peonyOnStem(dye(cosmos), fresh()), peonySide(dye(cosmos), fresh())],
        ['-72 -72 144 144', '0 0 280 340', '24 48 232 276'],
      )
    case 'ranunculus':
      return views(
        [
          ranunculusFace(48, dye(blush), fresh()),
          ranunculusOnStem(dye(blush), fresh()),
          ranunculusSide(dye(blush), fresh()),
        ],
        ['-72 -72 144 144', '0 0 280 340', '0 0 280 340'],
      )
    case 'anemone':
      return views(
        [anemoneFace(48, dye(poppy), fresh()), anemoneOnStem(dye(poppy), fresh()), anemoneSide(dye(poppy), fresh())],
        FACE,
      )
    case 'cosmos':
      return views(
        [cosmosFace(48, dye(cosmos), fresh()), cosmosOnStem(dye(cosmos), fresh()), cosmosSide(dye(cosmos), fresh())],
        FACE,
      )
    case 'daisy':
      return views(
        [daisyFace(48, dye(WHITE), fresh()), daisyOnStem(dye(WHITE), fresh()), daisySide(dye(WHITE), fresh())],
        FACE,
      )
    case 'tulip':
      return views(
        [tulipFace(48, dye(crimson), fresh()), tulipOnStem(dye(crimson), fresh()), tulipSide(dye(crimson), fresh())],
        FACE,
      )
    case 'larkspur':
      return views(
        [
          larkspurBloom(dye(larkspur), fresh()),
          larkspurOnStem(dye(larkspur), fresh()),
          larkspurSide(dye(larkspur), fresh()),
        ],
        ['-110 -90 210 190', '0 0 280 340', '0 0 280 340'],
      )
    case 'veronica':
      return views(
        [
          veronicaBloom(dye(delphinium), fresh()),
          veronicaOnStem(dye(delphinium), fresh()),
          veronicaSide(dye(delphinium), fresh()),
        ],
        ['-70 -110 150 240', '0 0 280 340', '0 0 280 340'],
      )
    case 'breath': {
      const ink = colour && colour.id !== 'white' ? colour.hex : null
      return views([breathBloom(fresh(), ink), breathOnStem(fresh(), ink), breathSide(fresh(), ink)], PLATE)
    }
    case 'yarrow':
      return views(
        [
          yarrowBloom(colour?.hex ?? null, fresh()),
          yarrowOnStem(colour?.hex ?? null, fresh()),
          yarrowSide(colour?.hex ?? null, fresh()),
        ],
        PLATE,
      )
    case 'sprays':
      return views(
        [spraysBloom(dye(blush), fresh()), spraysOnStem(dye(blush), fresh()), spraysSide(dye(blush), fresh())],
        PLATE,
      )
    case 'tiny':
      return views(
        [tinyBloom(dye(larkspur), fresh()), tinyOnStem(dye(larkspur), fresh()), tinySide(dye(larkspur), fresh())],
        PLATE,
      )
    case 'leaves': {
      const ink = colour?.hex
      return views([leavesBloom(fresh(), ink), leavesOnStem(fresh(), ink), leavesSide(fresh(), ink)], PLATE)
    }
    case 'berries':
      return views(
        [berriesBloom(dye(crimson), fresh()), berriesOnStem(dye(crimson), fresh()), berriesSide(dye(crimson), fresh())],
        PLATE,
      )
    case 'buds':
      return views(
        [budsBloom(dye(cosmos), fresh()), budsOnStem(dye(cosmos), fresh()), budsSide(dye(cosmos), fresh())],
        PLATE,
      )
    case 'forgetme':
      return views(
        [
          forgetmeBloom(dye(delphinium), fresh()),
          forgetmeOnStem(dye(delphinium), fresh()),
          forgetmeSide(dye(delphinium), fresh()),
        ],
        PLATE,
      )
    case 'fern': {
      const ink = colour?.hex
      return views(
        [fernBloom(fresh(), ink), fernOnStem(fresh(), ink), fernSide(fresh(), ink)],
        ['0 0 280 340', '0 0 280 340', '0 0 280 340'],
      )
    }
    case 'eucalyptus':
      return views(
        [
          eucalyptusFace(48, dye(WHITE), fresh()),
          eucalyptusOnStem(dye(WHITE), fresh()),
          eucalyptusSide(dye(WHITE), fresh()),
        ],
        ['-72 -72 144 144', '0 0 280 340', '0 0 280 340'],
      )
    case 'willow': {
      const ink = colour?.hex
      return views(
        [willowBloom(fresh(), ink), willowOnStem(fresh(), ink), willowSide(fresh(), ink)],
        ['0 0 280 340', '0 0 280 340', '0 0 280 340'],
      )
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

export function specimenSvg(id: CatalogId, colour?: BloomColour): string {
  const drawn = flowerViews(id, colour)
  return STEMMED_THUMB.has(id) ? drawn.stem : drawn.bloom
}
