/* Sprigs on stems that grow out from an inner path. Spacing and length are uneven. */
import { buildScheme, G } from './colour'
import type { BloomColour } from './colour'
import { bloomArea, paint, schedule } from './garland-paint'
import { D2R, f2, d, qpt } from './geometry'
import { HEADS, TOPDOWN, accentHead, filler, greenery, spike } from './forms'
import { garlandExtraFocal, mixedHead, retagFocalForms } from './focal-mix'
import { focalBunchTurns } from './focal-turn'
import { rngFrom } from './rng'
import type {
  FormTally,
  GenerateOptions,
  GenerateResult,
  Item,
  ItemFamily,
  Point,
} from './types'
import type { GarlandShape } from './types'

const GAP: Record<string, number> = { sprig: 34, light: 24, full: 16, heavy: 13 }
const STEM: Record<string, [number, number]> = {
  sprig: [44, 130],
  light: [48, 145],
  full: [52, 155],
  heavy: [46, 130],
}
const LARGE = ['peony', 'ranunculus', 'anemone']
const SMALL = ['cosmos', 'daisy', 'tulip']
const ACCENT = ['berries', 'buds', 'forgetme']
const FILL = ['breath', 'yarrow']
const GREEN = ['fern', 'eucalyptus', 'willow']
const SPIRE = ['larkspur', 'veronica']

type Bloom = {
  role: Item['role']
  form: string
  x: number
  y: number
  sx: number
  sy: number
  u: number
  outward: number
  bend: number
  R: number
  col: BloomColour | null
  fam: ItemFamily
  z: number
}

function move(x: number, y: number, dir: number, len: number): Point {
  const a = dir * D2R
  return { x: x + Math.cos(a) * len, y: y + Math.sin(a) * len }
}

function onCorner(shape: GarlandShape, u: number): boolean {
  const span = 40 / shape.length
  const turn = shape.at(u + span, 0).outward - shape.at(u - span, 0).outward
  const d = Math.abs(((turn + 540) % 360) - 180)
  // A circle turns about 24° across this span. Rectangle corners turn about 46°.
  return d > 32
}

function control(b: Bloom): Point {
  const a = (b.outward + 90) * D2R
  return {
    x: (b.sx + b.x) / 2 + Math.cos(a) * b.bend,
    y: (b.sy + b.y) / 2 + Math.sin(a) * b.bend,
  }
}

function generateGarland(o: GenerateOptions, shape: GarlandShape): GenerateResult {
  const rng = rngFrom(o.seed + ':' + o.shape)
  const S = buildScheme(rng, o.harmony, o.key)
  const gap = GAP[o.flush] ?? GAP.full
  const [stemLo, stemHi] = STEM[o.flush] ?? STEM.full
  const firstGreen = rng.pick(GREEN)
  const gForms = [firstGreen, rng.pick(GREEN.filter((g) => g !== firstGreen))]
  const blooms: Bloom[] = []
  let focalForm: string | undefined

  const put = (u: number, lean?: number): void => {
    const base = shape.at(u, rng.range(-7, 7))
    const dir = base.outward + (lean ?? rng.range(-32, 32))
    const long = rng.chance(0.2)
    let stem = rng.range(stemLo, stemHi) * (long ? rng.range(1.15, 1.5) : 1)
    const roll = rng.r()
    let role: Bloom['role']
    let form: string
    let R: number
    let col: BloomColour | null
    let fam: ItemFamily
    let z: number
    if (roll < 0.28) {
      role = 'line'
      form = rng.pick(SPIRE)
      R = rng.range(18, 30)
      stem *= rng.range(1.05, 1.35)
      col = rng.chance(0.5) ? S.support : S.keyLight
      fam = 'support'
      z = 3
    } else if (roll < 0.5) {
      role = 'greenery'
      form = gForms[blooms.length % 2]
      R = stem
      col = null
      fam = 'neutral'
      z = 0
    } else if (roll < 0.68) {
      role = 'secondary'
      form = rng.pick(SMALL)
      R = rng.range(14, 22)
      col = rng.pick([S.key, S.support, S.keyLight])
      fam = col === S.support ? 'support' : 'key'
      z = 3
    } else if (roll < 0.84) {
      const accent = rng.chance(0.55)
      role = accent ? 'accent' : 'filler'
      form = rng.pick(accent ? ACCENT : FILL)
      R = rng.range(11, 18)
      col = accent ? S.accent : rng.chance(0.5) ? null : S.support
      fam = accent ? 'accent' : col ? 'support' : 'neutral'
      z = accent ? 2 : 1
    } else {
      role = 'focal'
      const picked = rng.pick(LARGE)
      focalForm ??= picked
      form = focalForm ?? picked
      R = rng.range(22, 30)
      stem *= 0.72
      col = rng.chance(0.6) ? S.key : S.support
      fam = col === S.key ? 'key' : 'support'
      z = 4
    }
    const tip = move(base.x, base.y, dir, stem)
    blooms.push({
      role,
      form,
      x: tip.x,
      y: tip.y,
      sx: base.x,
      sy: base.y,
      u,
      outward: dir,
      bend: rng.range(-12, 12),
      R,
      col,
      fam,
      z,
    })
  }

  const n = Math.max(18, Math.round(shape.length / gap))
  for (let i = 0; i < n; i++) {
    const u = (i + rng.range(0.12, 0.88)) / n
    put(u)
    if (rng.chance(0.7)) put(u + rng.range(-0.42, 0.42) / n)
    if (onCorner(shape, u)) {
      put(u + rng.range(-0.35, 0.35) / n)
      put(u + rng.range(-0.35, 0.35) / n)
    }
  }

  paint(blooms, S)
  const primary = focalForm ?? LARGE[0]
  const extraFocalForms = retagFocalForms(blooms, primary, o.focalMix)
  const focalCount = blooms.filter((bloom) => bloom.role === 'focal').length
  extraFocalForms.forEach((form, i) => {
    blooms.push(
      garlandExtraFocal(blooms, form, focalCount + i, (u, lean, length) => {
        const wrapped = shape.closed ? ((u % 1) + 1) % 1 : Math.min(0.985, Math.max(0.015, u))
        const base = shape.at(wrapped, i % 2 === 0 ? 8 : -8)
        const tip = move(base.x, base.y, lean, length)
        return { x: tip.x, y: tip.y, sx: base.x, sy: base.y, u: wrapped }
      }),
    )
  })
  blooms.sort((a, b) => a.z - b.z)
  const focalTurn = focalBunchTurns(
    `${o.seed}:${o.shape}`,
    blooms.filter((b) => b.role === 'focal'),
  )

  let stems = ''
  let body = ''
  for (const b of blooms) {
    const b0 = { x: b.sx, y: b.sy }
    const c0 = control(b)
    const endPt = { x: b.x, y: b.y }
    const stemD = d`M${b0.x} ${b0.y}Q${c0.x} ${c0.y} ${endPt.x} ${endPt.y}`
    const when = schedule(b.u, b.role)
    stems += Pstem(stemD, when.stem)
    const hold = `style="--d:${when.head}ms"`
    if (b.role === 'greenery') {
      body += `<g class="arrive" ${hold} data-role="greenery" data-form="${b.form}">${greenery(b0, c0, endPt, rng, b.form, (a) => a)}</g>`
      continue
    }
    if (b.role === 'line') {
      const mid = qpt(b0, c0, endPt, 0.58)
      const midC = qpt(b0, c0, endPt, 0.8)
      body += `<g class="arrive" ${hold} data-role="line" data-form="${b.form}" data-colour="${b.col!.name}">${spike(mid, midC, endPt, b.R, b.col!, rng, b.form)}</g>`
      continue
    }
    const face = TOPDOWN.has(b.form)
    const jitter = face ? rng.range(-18, 18) : rng.range(-8, 8)
    const turn = b.role === 'focal' ? (focalTurn.get(b) ?? 0) : 0
    const rot = face ? (turn !== 0 ? turn : jitter) : b.outward + 90 + (turn !== 0 ? turn : jitter)
    let innerSvg: string
    if (b.role === 'accent')
      innerSvg = `<g transform="translate(${f2(b.x)} ${f2(b.y)}) rotate(${f2(rot)})">${accentHead(b.R, b.col!, rng, b.form)}</g>`
    else if (b.role === 'filler') innerSvg = filler(b.x, b.y, b.R, b.col, rng, b.form, rot)
    else {
      const head =
        b.role === 'focal'
          ? mixedHead(b, b.form, b.R, b.col!, rng, `${o.seed}:focal:${b.u}:${b.form}`)
          : HEADS[b.form](b.R, b.col!, rng)
      innerSvg = `<g transform="translate(${f2(b.x)} ${f2(b.y)}) rotate(${f2(rot)})${TOPDOWN.has(b.form) ? ' scale(1 .86)' : ''}">${head}</g>`
    }
    body += `<g class="open" ${hold} data-role="${b.role}" data-form="${b.form}"${b.col ? ` data-colour="${b.col.name}"` : ''}>${innerSvg}</g>`
  }

  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const b of blooms) {
    const pad = b.role === 'line' ? b.R + 28 : b.R + 14
    for (const p of [
      { x: b.x, y: b.y },
      { x: b.sx, y: b.sy },
    ]) {
      x0 = Math.min(x0, p.x - pad)
      y0 = Math.min(y0, p.y - pad)
      x1 = Math.max(x1, p.x + pad)
      y1 = Math.max(y1, p.y + pad)
    }
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(x0)} ${f2(y0)} ${f2(x1 - x0)} ${f2(y1 - y0)}" stroke-opacity=".55" role="img" aria-label="Generated garland, ${o.seed}">` +
    `<g data-layer="stems">${stems}</g>${body}</svg>`

  const items: Item[] = blooms.map((b) => ({
    role: b.role,
    form: b.form,
    x: b.x,
    y: b.y,
    th: b.outward,
    rho: 0,
    z: b.z,
    R: b.R,
    col: b.col,
    fam: b.fam,
  }))

  const tally = (role: string): FormTally => {
    const m: FormTally = {}
    items
      .filter((i) => i.role === role)
      .forEach((i) => {
        m[i.form] = m[i.form] || { n: 0, c: new Set() }
        m[i.form].n++
        if (i.col) m[i.form].c.add(i.col.name)
      })
    return m
  }

  const share = { key: 0, support: 0, accent: 0, neutral: 0 }
  for (const b of blooms) share[b.fam] += bloomArea(b)
  const sum = Object.values(share).reduce((a, c) => a + c, 0) || 1
  for (const k of Object.keys(share) as (keyof typeof share)[]) share[k] /= sum

  return {
    svg,
    S,
    items,
    shares: share,
    checks: [
      { ok: true, t: 'Flowers follow the path', v: `${items.length} blooms` },
      { ok: true, t: 'No gathered ribbon', v: shape.label },
    ],
    recolour: false,
    tally,
    forms: {
      focalForm: primary,
      lineForm: SPIRE[0],
      accForm: ACCENT[0],
      filForm: FILL[0],
      gForms,
    },
    paths: (svg.match(/<(path|circle|ellipse)\b/g) || []).length,
    nF: blooms.filter((b) => b.role === 'focal').length,
  }
}

function Pstem(dd: string, delayMs: number): string {
  return `<path class="stem" pathLength="1" style="--d:${delayMs}ms" d="${dd}" fill="none" stroke="${G.sage}" stroke-width="1.2" stroke-linecap="round"/>`
}

export { generateGarland }
