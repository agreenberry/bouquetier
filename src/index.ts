/** Headless package surface: generator, colour model, and types. */
export { generate, generateBouquet, SHAPES, FLUSH, NAMES, B } from './lib/generate'
export {
  BLOOMS,
  WHITE,
  G,
  HARMONIES,
  CLASH,
  buildScheme,
  clashes,
  deepOf,
  mix,
  hue,
  hueDist,
  INK,
} from './lib/colour'
export type { BloomColour, HarmonyId, Scheme } from './lib/colour'
export { freshSeed, rngFrom, hashStr, WORDS } from './lib/rng'
export type { Rng } from './lib/rng'
export type {
  BouquetierState,
  FormTally,
  GenerateOptions,
  GenerateResult,
  RuleCheck,
} from './lib/types'
