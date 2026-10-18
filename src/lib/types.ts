import type { BloomColour, Scheme } from './colour'

export type Point = { x: number; y: number }

export type FanShape = {
  kind: 'fan'
  label: string
  a: [number, number]
  env: (t: number) => number
  near?: (t: number) => number
  focal: { t: number; f: number }
  stand?: { x: number; y: number }
  greenReach?: [number, number]
}

export type GarlandPoint = {
  x: number
  y: number
  tangent: number
  outward: number
}

export type GarlandShape = {
  kind: 'garland'
  label: string
  length: number
  closed: boolean
  at: (u: number, lateral: number) => GarlandPoint
}

export type Shape = FanShape | GarlandShape

export type FlushRecipe = {
  label: string
  focal: number[]
  sec: number[][]
  line: number
  filler: number
  accent: number
  green: number
  scale: number
  reach?: number
  wisps?: number
  drapes?: number
  bloom?: number
}

export type GarlandId = 'wreath' | 'rectangle'

export type ShapeSize = { width: number; height: number }

export type GarlandSizes = Record<GarlandId, ShapeSize>

export type GenerateOptions = {
  seed: string
  harmony: string
  key: string
  shape: string
  flush: string
  width?: number
  height?: number
  /** Extra focal species. The drawing's own focal stays first and is not listed here. */
  focalMix?: string[]
}

export type RuleCheck = {
  ok: boolean
  t: string
  v: string
}

export type FormTally = Record<string, { n: number; c: Set<string> }>

export type ItemRole =
  | 'focal'
  | 'line'
  | 'secondary'
  | 'accent'
  | 'filler'
  | 'wisp'
  | 'fill'
  | 'greenery'
  | 'drape'

export type ItemFamily = 'key' | 'support' | 'accent' | 'neutral'

export type Item = {
  role: ItemRole
  form: string
  x: number
  y: number
  th: number
  rho: number
  z: number
  R?: number
  col?: BloomColour | null
  fam?: ItemFamily
  back?: boolean
  tag?: string
  preset?: { b0: Point; c0: Point; end: Point }
  b0?: Point
  c0?: Point
  end?: Point
  tilt?: number
}

export type GenerateResult = {
  svg: string
  S: Scheme
  items: Item[]
  shares: Record<string, number>
  checks: RuleCheck[]
  recolour: boolean
  tally: (role: string) => FormTally
  forms: {
    focalForm: string
    lineForm: string
    accForm: string
    filForm: string
    gForms: string[]
  }
  paths: number
  nF: number
}

export type BouquetierState = GenerateOptions & {
  animate: boolean
  sizes: GarlandSizes
}
