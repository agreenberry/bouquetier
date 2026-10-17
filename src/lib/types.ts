import type { Scheme } from './colour'

export type Point = { x: number; y: number }

export type Shape = {
  label: string
  a: [number, number]
  env: (t: number) => number
  near?: (t: number) => number
  focal: { t: number; f: number }
  stand?: { x: number; y: number }
  greenReach?: [number, number]
}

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

export type GenerateOptions = {
  seed: string
  harmony: string
  key: string
  shape: string
  flush: string
}

export type RuleCheck = {
  ok: boolean
  t: string
  v: string
}

export type FormTally = Record<string, { n: number; c: Set<string> }>

export type GenerateResult = {
  svg: string
  S: Scheme
  items: Array<Record<string, unknown>>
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
}
