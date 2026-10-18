/* Arrangement generate(), recipe tallies, and rule checks. Florist rule comments preserved. */
import { rngFrom } from './rng'
import { G, buildScheme, clashes, deepOf, mix } from './colour'
import type { BloomColour } from './colour'
import { D2R, f2, d, qpt, qtan, clampUp } from './geometry'
import { claspLeaf } from './wash'
import { TOPDOWN, spike, filler, accentHead, wisp, greenery, leafSprig, tinyHead } from './forms'
import { bouquetExtraFocal, mixedHead, retagFocalForms } from './focal-mix'
import { bunchRotation, planFocalTurns } from './focal-turn'
import { B, SHAPES as FAN_SHAPES, FLUSH, NAMES, MAIN_K } from './arrangement'
import { GARLANDS, GARLAND_SIZE, garlandShape } from './garland-path'
import { generateGarland } from './garland'
import { ribbonBow } from './ribbon'
import type {
  FlushRecipe,
  GenerateOptions,
  GenerateResult,
  Item,
  ItemFamily,
  Point,
  Shape,
} from './types'

type PlacedEntry = { x: number; y: number; r: number; main?: boolean }

type SpotResult = { x: number; y: number; th: number; rho: number }

type FocalPos = {
  th: number
  rho: number
  r: number
  back?: boolean
  tag?: string
}

type BodyFragment = { z: number; rho: number; s: string }

const SHAPES: Record<string, Shape> = { ...FAN_SHAPES, ...GARLANDS }

function generate(o: GenerateOptions): GenerateResult {
  const rng = rngFrom(o.seed)
  const found = SHAPES[o.shape]
  if (found?.kind === 'garland') {
    const defaults = GARLAND_SIZE[o.shape as keyof typeof GARLAND_SIZE]
    const sized = garlandShape(o.shape, o.width ?? defaults.width, o.height ?? defaults.height)
    if (!sized) throw new Error(`Unknown shape ${o.shape}`)
    return generateGarland(o, sized)
  }
  if (!found) throw new Error(`Unknown shape ${o.shape}`)
  const sh = found
  const fl: FlushRecipe = { ...FLUSH[o.flush] }
  const sc = fl.scale
  if (o.shape === 'spray' && fl.reach) fl.reach = Math.max(fl.reach, 0.85)
  if (o.shape === 'posy')
    fl.reach = ({ sprig: 0.55, light: 0.66, full: 0.72, heavy: 0.78 } as Record<string, number>)[
      o.flush
    ]
  const S = buildScheme(rng, o.harmony, o.key)
  const placed: PlacedEntry[] = []
  const items: Item[] = []

  const reach = (th: number, f: number): number => {
    const n = sh.near ? sh.near(th) : 0
    return (n + (sh.env(th) - n) * f) * sc * (fl.reach || 1)
  }

  let axis = B.x
  let bal = 0
  const weigh = (x: number, area: number): void => {
    bal += area * (x - axis)
  }

  function spot(
    n: number,
    i: number,
    fr: [number, number],
    r: number,
    k: number,
    pad = 0,
    wa = 0,
  ): SpotResult {
    const [a0, a1] = sh.a
    let best: SpotResult | null = null
    let bs = -1
    const oks: SpotResult[] = []
    for (let tr = 0; tr < (wa ? 120 : 60) && oks.length < (wa ? 6 : 1); tr++) {
      const th =
        !wa && tr < 20
          ? a0 - pad + ((a1 - a0 + 2 * pad) * (i + rng.r())) / n
          : rng.range(a0 - pad, a1 + pad)
      const rho = reach(th, rng.range(fr[0], fr[1]))
      const x = B.x + rho * Math.sin(th * D2R)
      const y = B.y - rho * Math.cos(th * D2R)
      let m = Infinity
      for (const p of placed) {
        const q = Math.hypot(p.x - x, p.y - y) / (p.r + r)
        if (q < m) m = q
      }
      if (m >= k) oks.push({ x, y, th, rho })
      else if (m > bs) {
        bs = m
        best = { x, y, th, rho }
      }
    }
    if (oks.length)
      best = wa
        ? oks.reduce((b, c) =>
            Math.abs(bal + wa * (c.x - axis)) < Math.abs(bal + wa * (b.x - axis)) ? c : b,
          )
        : oks[0]
    if (wa) weigh(best!.x, wa)
    placed.push({ x: best!.x, y: best!.y, r })
    return best!
  }

  function spotMain(
    _n: number,
    _i: number,
    fr: [number, number],
    r: number,
  ): SpotResult & { ok: boolean } {
    const [a0, a1] = sh.a
    const area = Math.PI * r * r
    const oks: SpotResult[] = []
    let best: SpotResult | null = null
    let bs = -1
    for (let tr = 0; tr < 140 && oks.length < 8; tr++) {
      const th = rng.range(a0, a1)
      const rho = reach(th, rng.range(fr[0], fr[1]))
      const x = B.x + rho * Math.sin(th * D2R)
      const y = B.y - rho * Math.cos(th * D2R)
      let m = Infinity
      for (const p of placed) {
        const q = Math.hypot(p.x - x, p.y - y) / (p.r + r) / (p.main ? MAIN_K : 0.8)
        if (q < m) m = q
      }
      if (m >= 1) oks.push({ x, y, th, rho })
      else if (m > bs) {
        bs = m
        best = { x, y, th, rho }
      }
    }
    let ok: boolean
    if (oks.length) {
      best = oks.reduce((b, c) =>
        Math.abs(bal + area * (c.x - axis)) < Math.abs(bal + area * (b.x - axis)) ? c : b,
      )
      ok = true
    } else {
      ok = bs >= 0.97
    }
    if (ok) {
      placed.push({ x: best!.x, y: best!.y, r, main: true })
      weigh(best!.x, area)
    }
    return { ...best!, ok }
  }

  // 1 · focal
  const bf = fl.bloom || 1
  const focalForm = rng.pick(['peony', 'ranunculus', 'anemone'])
  const nF = rng.pick(fl.focal)
  const FR = rng.range(46, 54) * sc * bf
  const fth = sh.focal.t + rng.range(-4, 4)
  const frho = reach(fth, sh.focal.f)
  const fpos: FocalPos[] = [{ th: fth, rho: frho, r: FR }]
  const polar = (th: number, rho: number): Point => ({
    x: B.x + rho * Math.sin(th * D2R),
    y: B.y - rho * Math.cos(th * D2R),
  })
  const m0 = polar(fth, frho)
  const swing = (
    s: number,
    rho: number,
    r: number,
    gap: number,
    from = 12,
  ): number => {
    let off = from
    while (off < 70) {
      const q = polar(fth + s * off, rho)
      if (Math.hypot(q.x - m0.x, q.y - m0.y) >= (FR + r) * gap) break
      off += 1
    }
    return fth + s * off
  }
  const side = rng.pick([-1, 1])
  const fromMain = (
    ang: number,
    dist: number,
  ): { th: number; rho: number } => {
    let dx = Math.cos(ang * D2R)
    let dy = Math.sin(ang * D2R)
    if (sh.stand) {
      dx *= sh.stand.x
      dy *= sh.stand.y
      const l = Math.hypot(dx, dy)
      dx /= l
      dy /= l
    }
    const x = m0.x + dx * dist
    const y = m0.y + dy * dist
    return {
      th: Math.atan2(x - B.x, B.y - y) / D2R,
      rho: Math.hypot(x - B.x, B.y - y),
    }
  }

  if (nF === 2) {
    const r = FR * 0.76
    const a = rng.range(24, 36)
    const d2 = (FR + r) * MAIN_K * 1.03
    fpos.push({ ...fromMain(side > 0 ? a : 180 - a, d2), r })
    const rs = FR * rng.range(0.56, 0.62)
    const b = rng.range(50, 66)
    fpos.push({
      ...fromMain(side > 0 ? 180 - b : b, FR * rng.range(1.65, 1.85)),
      r: rs,
      back: true,
    })
  }

  if (nF === 4) {
    {
      const r = FR * 0.88
      const e = rng.range(58, 66)
      fpos.push({
        ...fromMain(side > 0 ? e : 180 - e, (FR + r) * rng.range(1.2, 1.28)),
        r,
      })
    }
    {
      const rho = frho * rng.range(0.78, 0.86)
      const r = FR * 0.88
      fpos.push({
        th: swing(-side, rho, r, MAIN_K) + -side * rng.range(0, 3),
        rho,
        r,
      })
    }
  }

  const smalls: { s: number; up: boolean }[] =
    o.flush === 'heavy'
      ? [
          { s: -side, up: true },
          { s: side, up: false },
        ]
      : o.flush === 'full'
        ? []
        : o.flush === 'light'
          ? [{ s: rng.pick([-1, 1]), up: true }]
          : []
  for (const { s, up } of smalls) {
    const r = FR * rng.range(0.56, 0.62)
    if (o.flush === 'heavy' && !up) {
      const t = rng.r()
      const e = 12 + 12 * t
      const dist = FR * (1.5 + 0.2 * t)
      fpos.push({ ...fromMain(s > 0 ? e : 180 - e, dist), r, back: true, tag: 'lowSmall' })
      continue
    }
    const rho = frho * (up ? rng.range(1.1, 1.18) : rng.range(0.84, 0.9))
    fpos.push({
      th: swing(s, rho, r, o.flush === 'light' ? 1.06 : 0.6, 4),
      rho,
      r,
      back: true,
    })
  }

  if (o.flush === 'heavy') {
    const r = FR * rng.range(0.6, 0.66)
    let best: { th: number; rho: number } | null = null
    let bm = -1
    for (const k of [0.82, 0.76, 0.7, 0.64])
      for (let a = 65; a <= 115; a += 5) {
        const c = fromMain(a + rng.range(-2, 2), (FR + r) * k)
        const p = polar(c.th, c.rho)
        let m = Infinity
        fpos.slice(1).forEach((q) => {
          const qq = polar(q.th, q.rho)
          m = Math.min(m, Math.hypot(p.x - qq.x, p.y - qq.y) / (r + q.r))
        })
        const sc2 = Math.min(m, 1) + k * 0.15
        if (sc2 > bm) {
          bm = sc2
          best = c
        }
      }
    fpos.push({ ...best!, r, back: true })
  }

  if (o.shape === 'spray') {
    const lift = FR * rng.range(2.5, 3) * (o.flush === 'sprig' ? 0.35 : 1)
    fpos.forEach((p) => {
      const q = polar(p.th, p.rho)
      const x = q.x
      const y = q.y - lift * Math.pow(p.r / FR, 0.6)
      p.th = Math.atan2(x - B.x, B.y - y) / D2R
      p.rho = Math.hypot(x - B.x, B.y - y)
    })
    fpos
      .filter((p) => p.tag === 'lowSmall')
      .forEach((p) => {
        for (let k = 0; k < 40; k++) {
          const q = polar(p.th, p.rho)
          const hit = fpos.some(
            (o2) =>
              o2 !== p &&
              !o2.back &&
              o2 !== fpos[0] &&
              Math.hypot(polar(o2.th, o2.rho).x - q.x, polar(o2.th, o2.rho).y - q.y) <
                (o2.r + p.r) * 0.92,
          )
          if (!hit) break
          const y = q.y - 4
          p.th = Math.atan2(q.x - B.x, B.y - y) / D2R
          p.rho = Math.hypot(q.x - B.x, B.y - y)
        }
      })
    const mq = polar(fpos[0].th, fpos[0].rho)
    const clearK = o.flush === 'light' ? 1.06 : 0.6
    fpos
      .filter((p) => p.back && p.tag !== 'lowSmall')
      .forEach((p) => {
        for (let k = 0; k < 60; k++) {
          const q = polar(p.th, p.rho)
          if (Math.hypot(q.x - mq.x, q.y - mq.y) >= (FR + p.r) * clearK) break
          const y = q.y - 4
          p.th = Math.atan2(q.x - B.x, B.y - y) / D2R
          p.rho = Math.hypot(q.x - B.x, B.y - y)
        }
      })
  }

  let nFocal = fpos.length
  axis = m0.x
  {
    const pts = fpos.map((p) => ({
      ...polar(p.th, p.rho),
      w: p.r * p.r * (p.back ? 0.5 : 1),
    }))
    const W = pts.reduce((s, q) => s + q.w, 0)
    const dx = axis - pts.reduce((s, q) => s + q.x * q.w, 0) / W
    fpos.forEach((p, i) => {
      const x = pts[i].x + dx
      const y = pts[i].y
      p.th = Math.atan2(x - B.x, B.y - y) / D2R
      p.rho = Math.hypot(x - B.x, B.y - y)
    })
  }
  fpos.forEach((p) => weigh(polar(p.th, p.rho).x, Math.PI * p.r * p.r * (p.back ? 0.5 : 1)))
  fpos.forEach((p, i) => {
    const x = B.x + p.rho * Math.sin(p.th * D2R)
    const y = B.y - p.rho * Math.cos(p.th * D2R)
    placed.push({ x, y, r: p.back ? p.r * 0.55 : p.r, main: !p.back })
    items.push({
      role: 'focal',
      form: focalForm,
      tag: p.tag,
      x,
      y,
      th: p.th,
      rho: p.rho,
      R: p.r,
      col: p.back
        ? { ...S.key, hex: mix(S.key.hex, deepOf(S.key), 0.12) }
        : S.key,
      fam: 'key',
      z: p.back ? 2.8 : 4 + (i ? 0 : 0.5),
      back: !!p.back,
    })
  })

  // 2 · line
  const lineForm = rng.pick(['larkspur', 'veronica'])
  const lineCol = S.support
  for (let i = 0; i < fl.line; i++) {
    const p = spot(fl.line, i, [0.96, 1.07], 16, 0.9)
    const R = rng.range(20, 25) * sc
    weigh(p.x, R * R * 5)
    items.push({ role: 'line', form: lineForm, ...p, R, col: lineCol, fam: 'support', z: 1 })
  }

  // 3 · secondary
  const secPlan = rng.pick(fl.sec)
  const forms = [...['cosmos', 'tulip', 'daisy']].sort(() => rng.r() - 0.5)
  const nSec = secPlan.reduce((a, b) => a + b, 0)
  let si = 0
  secPlan.forEach((cnt, vi) => {
    const col: BloomColour | null = secPlan.length > 1 ? (vi === 0 ? S.support : S.keyLight) : null
    for (let j = 0; j < cnt; j++) {
      let R =
        (forms[vi] === 'tulip'
          ? rng.range(22, 26)
          : forms[vi] === 'daisy'
            ? rng.range(19, 23)
            : rng.range(24, 29)) *
        sc *
        bf
      const i0 = si++
      let p: SpotResult & { ok: boolean }
      for (let shrink = 0; shrink < 4; shrink++) {
        p = spotMain(nSec, i0, [0.44, 0.88], R)
        if (p.ok) break
        R *= 0.92
      }
      const c: BloomColour = col || (j % 2 ? S.keyLight : S.support)
      const fam: ItemFamily = c === S.support ? 'support' : 'key'
      items.push({ role: 'secondary', form: forms[vi], ...p!, R, col: c, fam, z: 3 })
    }
  })

  // 4 · accent
  const accForm = rng.pick(['berries', 'buds', 'forgetme'])
  for (let i = 0; i < fl.accent; i++) {
    const R = rng.range(10, 13) * sc
    const p = spot(fl.accent, i, [0.76, 0.99], 11, 0.9, 0, R * R * 2.2)
    items.push({ role: 'accent', form: accForm, ...p, R, col: S.accent, fam: 'accent', z: 2.5 })
  }

  // 5 · filler
  const filForm = rng.pick(['breath', 'yarrow'])
  const filCol: BloomColour | null = rng.chance(0.65)
    ? null
    : rng.chance(0.5)
      ? S.support
      : S.keyLight
  for (let i = 0; i < fl.filler; i++) {
    const R = rng.range(20, 26) * sc
    const p = spot(fl.filler, i, [0.62, 0.95], 20, 0.55, 0, R * R * 0.9)
    const fam: ItemFamily | undefined = filCol
      ? filCol === S.support
        ? 'support'
        : 'key'
      : 'neutral'
    items.push({ role: 'filler', form: filForm, ...p, R, col: filCol, fam, z: 2 })
  }

  // 5b · flower sprays
  for (let i = 0; i < (fl.wisps || 0); i++) {
    const R = rng.range(13, 16) * sc
    const p = spot(fl.wisps!, i, [0.8, 1.02], R, 0.5)
    const c: BloomColour | null = rng.weighted([null, S.keyLight, S.accent], [0.5, 0.25, 0.25])
    const fam: ItemFamily = c === S.accent ? 'accent' : c ? 'key' : 'neutral'
    items.push({ role: 'wisp', form: 'sprays', ...p, R, col: c, fam, z: 2.4 })
  }

  // 6 · fill
  const mainF = items.find((i) => i.role === 'focal')!
  const fillCap = ({ sprig: 8, light: 22, full: 70, heavy: 80 } as Record<string, number>)[
    o.flush
  ]
  const tinyCol: BloomColour = {
    ...S.support,
    hex: mix(S.support.hex, '#FFFFFF', 0.35),
  }
  for (let n = 0; n < fillCap; n++) {
    let best: { x: number; y: number; th: number; rho: number; low: boolean } | null = null
    let bc = -Infinity
    for (let c = 0; c < 40; c++) {
      const [a0, a1] = sh.a
      const ff = rng.range(0.08, 0.97)
      const th = rng.range(a0, a1) * (ff < 0.28 ? 0.6 : 1)
      const rho = reach(th, ff)
      const x = B.x + rho * Math.sin(th * D2R)
      const y = B.y - rho * Math.cos(th * D2R)
      let clear = Infinity
      for (const p of placed) clear = Math.min(clear, Math.hypot(p.x - x, p.y - y) - p.r)
      const score = clear - 0.09 * Math.hypot(x - mainF.x, y - mainF.y)
      if (clear >= (fl.wisps ? 8 : 12) * sc && score > bc) {
        bc = score
        best = { x, y, th, rho, low: ff < 0.28 }
      }
    }
    if (!best) break
    const { x, y, th, rho } = best
    const r = 11 * sc
    const form = best.low
      ? 'leaves'
      : rng.weighted(['breath', 'tiny', 'leaves'], [0.4, 0.35, 0.25])
    placed.push({ x, y, r })
    items.push({
      role: 'fill',
      form,
      x,
      y,
      th,
      rho,
      R: form === 'breath' ? 14 * sc : form === 'tiny' ? 9 * sc : r,
      col: form === 'tiny' ? tinyCol : null,
      z: 2.2,
    })
  }

  // 7 · greenery
  const gForms = [rng.pick(['fern', 'eucalyptus', 'willow'])]
  gForms.push(rng.pick(['fern', 'eucalyptus', 'willow'].filter((f) => f !== gForms[0])))
  for (let i = 0; i < fl.green; i++) {
    const [a0, a1] = sh.a
    const th = a0 - 8 + ((a1 - a0 + 16) * (i + rng.r())) / fl.green
    const rho = reach(th, rng.range(...(sh.greenReach || ([0.8, 1.03] as [number, number]))))
    items.push({
      role: 'greenery',
      form: gForms[i % 2],
      x: B.x + rho * Math.sin(th * D2R),
      y: B.y - rho * Math.cos(th * D2R),
      th,
      rho,
      z: 0,
    })
  }

  // 8 · drapes
  {
    const sides: number[] = fl.drapes ? [-1, 1] : []
    for (const sd of sides) {
      const [a0, a1] = sh.a
      const edge = sd < 0 ? a0 : a1
      const th = edge * 0.85
      const base = reach(th, rng.range(0.38, 0.5))
      const c0: Point = {
        x: B.x + base * Math.sin(th * D2R) * 1.15,
        y: B.y - base * Math.cos(th * D2R) * 1.05,
      }
      const end: Point = {
        x: c0.x + sd * rng.range(55, 95) * sc,
        y: c0.y + rng.range(30, 60) * sc,
      }
      items.push({
        role: 'drape',
        form: rng.pick(gForms),
        x: end.x,
        y: end.y,
        th: Math.atan2(end.x - B.x, B.y - end.y) / D2R,
        rho: Math.hypot(end.x - B.x, B.y - end.y),
        preset: { b0: { x: B.x + rng.range(-5, 5), y: B.y }, c0, end },
        z: 0.5,
      })
    }
  }

  // colour balance
  const area = (it: Item): number =>
    it.role === 'focal' || it.role === 'secondary'
      ? Math.PI * it.R! * it.R! * (it.form === 'tulip' ? 0.7 : it.form === 'daisy' ? 0.6 : 1)
      : it.role === 'line'
        ? it.R! * it.R! * 5
        : it.role === 'accent'
          ? it.R! * it.R! * 2.2
          : it.role === 'filler'
            ? it.R! * it.R! * 0.9
            : it.role === 'wisp'
              ? it.R! * it.R! * 1.2
              : 0
  const share = (): Record<string, number> => {
    const t: Record<string, number> = { key: 0, support: 0, accent: 0, neutral: 0 }
    items.forEach((it) => {
      if (it.fam) t[it.fam] += area(it)
    })
    const s = Object.values(t).reduce((a, b) => a + b, 0)
    for (const k in t) t[k] /= s
    return t
  }
  let shares = share()
  let recolour = false
  if (shares.accent < 0.06) {
    const secs = items.filter((i) => i.role === 'secondary').sort((a, b) => b.rho - a.rho)
    if (secs.length >= 5 && S.accent.id !== 'fern-accent') {
      secs[0].col = S.accent
      secs[0].fam = 'accent'
      recolour = true
      shares = share()
    }
  }

  const extraFocalForms = retagFocalForms(items, focalForm, o.focalMix)

  // stems
  const cuts: number[] = []
  items.forEach((it) => {
    if (it.preset) {
      it.b0 = it.preset.b0
      it.c0 = it.preset.c0
      it.end = it.preset.end
      it.tilt = 0
      return
    }
    const bx = B.x + rng.range(-7, 7)
    const b0: Point = { x: bx, y: B.y }
    const end: Point =
      it.form === 'tulip' ? { x: it.x, y: it.y + it.R! * 0.5 } : { x: it.x, y: it.y }
    const c0: Point = {
      x: bx + (end.x - bx) * rng.range(0.15, 0.35),
      y: B.y - (B.y - end.y) * rng.range(0.5, 0.65),
    }
    it.b0 = b0
    it.c0 = c0
    it.end = end
    it.tilt = clampUp(qtan(b0, c0, end, 1) + 90)
    if (cuts.length < 14) cuts.push(bx)
  })

  const delayBase: Record<string, number> = {
    greenery: 0,
    drape: 150,
    line: 500,
    filler: 900,
    fill: 1100,
    wisp: 1300,
    accent: 1500,
    secondary: 1000,
    focal: 1250,
  }
  let stemSvg = ''
  const body: BodyFragment[] = []
  const focalPlan = planFocalTurns(
    o.seed,
    items.filter((it) => it.role === 'focal'),
    extraFocalForms.length,
  )

  items.forEach((it, itemIndex) => {
    const dl = delayBase[it.role] + Math.round(rng.range(0, 350))
    if (it.role === 'drape') {
      body.push({
        z: 0.5,
        rho: it.rho,
        s: `<g class="grow" style="--d:${dl}ms" data-role="drape" data-form="${it.form}">${greenery(it.b0!, it.c0!, it.end!, rng, it.form, (a: number) => Math.max(-165, Math.min(165, a)))}</g>`,
      })
      return
    }
    if (it.role === 'greenery') {
      body.push({
        z: 0,
        rho: it.rho,
        s: `<g class="grow" style="--d:${dl}ms" data-role="greenery" data-form="${it.form}">${greenery(it.b0!, it.c0!, it.end!, rng, it.form)}</g>`,
      })
      return
    }
    stemSvg += `<path class="stem" pathLength="1" style="--d:${Math.max(0, dl - 450)}ms" d="${d`M${it.b0!.x} ${it.b0!.y}Q${it.c0!.x} ${it.c0!.y} ${it.end!.x} ${it.end!.y}`}" fill="none" stroke="${G.fern}" stroke-width="${it.role === 'fill' || it.role === 'wisp' ? 0.5 : it.role === 'filler' ? 0.6 : 0.95}" stroke-linecap="round"/>`
    if ((it.role === 'focal' || it.role === 'secondary') && rng.chance(0.45)) {
      const t = rng.range(0.4, 0.55)
      const p = qpt(it.b0!, it.c0!, it.end!, t)
      const a = qtan(it.b0!, it.c0!, it.end!, t)
      stemSvg += claspLeaf(p.x, p.y, clampUp(a + 90 + (rng.chance(0.5) ? 38 : -38)))
    }
    let inner: string
    if (it.role === 'line') {
      body.push({
        z: 1,
        rho: it.rho,
        s: `<g class="grow" style="--d:${dl}ms" data-role="line" data-form="${it.form}" data-colour="${it.col!.name}">${spike(it.b0!, it.c0!, it.end!, it.R!, it.col as BloomColour, rng, it.form)}</g>`,
      })
      return
    }
    if (it.role === 'wisp') {
      body.push({
        z: 2.4,
        rho: it.rho,
        s: `<g class="grow" style="--d:${dl}ms" data-role="wisp"${it.col ? ` data-colour="${(it.col as BloomColour).name}"` : ''}>${wisp(it.b0!, it.c0!, it.end!, it.R!, it.col as BloomColour | null, rng)}</g>`,
      })
      return
    }
    if (it.role === 'fill')
      inner =
        it.form === 'breath'
          ? filler(it.x, it.y, it.R!, null, rng, 'breath', it.tilt!)
          : it.form === 'tiny'
            ? `<g transform="translate(${f2(it.x)} ${f2(it.y)}) rotate(${f2(it.tilt! * 0.5)})">${tinyHead(it.R!, it.col as BloomColour, rng)}</g>`
            : leafSprig(it.x, it.y, it.R!, it.tilt!, rng)
    else if (it.role === 'filler')
      inner = filler(it.x, it.y, it.R!, it.col as BloomColour | null, rng, it.form, it.tilt!)
    else if (it.role === 'accent')
      inner = `<g transform="translate(${f2(it.x)} ${f2(it.y)}) rotate(${f2(it.tilt! * 0.6)})">${accentHead(it.R!, it.col as BloomColour, rng, it.form)}</g>`
    else {
      const td = TOPDOWN.has(it.form)
      const turn = it.role === 'focal' ? (focalPlan.turns.get(it) ?? 0) : 0
      const angle = bunchRotation(it.tilt! * (td ? 0.45 : 0.9), turn, td)
      inner = `<g transform="translate(${f2(it.x)} ${f2(it.y)}) rotate(${f2(angle)})${td ? ' scale(1 .86)' : ''}">${mixedHead(it, it.form, it.R!, it.col as BloomColour, rng, `${o.seed}:focal:${itemIndex}:${it.form}`)}</g>`
    }
    body.push({
      z: it.back ? 2.8 : ({ greenery: 0, drape: 0.5, stem: 0, line: 1, filler: 2, fill: 2.2, wisp: 2.4, accent: 2.5, secondary: 3, focal: 4 } as Record<string, number>)[it.role],
      rho: it.rho,
      s: `<g class="${it.role === 'filler' || it.role === 'fill' ? 'grow' : 'open'}" style="--d:${dl}ms" data-role="${it.role}" data-form="${it.form}"${it.col ? ` data-colour="${(it.col as BloomColour).name}"` : ''}>${inner}</g>`,
    })
  })
  body.sort((a, b) => a.z - b.z || b.rho - a.rho)

  let cutSvg = ''
  cuts.forEach((bx) => {
    const ex = B.x + (bx - B.x) * 3 + rng.range(-3, 3)
    const ey = B.y + rng.range(60, 74)
    cutSvg += `<path d="${d`M${bx} ${B.y}L${ex} ${ey}`}" stroke="${G.fern}" stroke-width="1.1" stroke-linecap="butt" fill="none"/>`
  })
  const focalBase = items.filter((it) => it.role === 'focal').length
  extraFocalForms.forEach((form, i) => {
    const fork = rngFrom(`${o.seed}:extra-focal:${i}:${form}`)
    const it = bouquetExtraFocal(items, form, focalBase + i)
    const bx = B.x + fork.range(-7, 7)
    const b0: Point = { x: bx, y: B.y }
    const end: Point =
      it.form === 'tulip' ? { x: it.x, y: it.y + (it.R ?? 0) * 0.5 } : { x: it.x, y: it.y }
    const c0: Point = {
      x: bx + (end.x - bx) * fork.range(0.15, 0.35),
      y: B.y - (B.y - end.y) * fork.range(0.5, 0.65),
    }
    it.b0 = b0
    it.c0 = c0
    it.end = end
    it.tilt = clampUp(qtan(b0, c0, end, 1) + 90)
    items.push(it)
    const dl = 1250 + Math.round(fork.range(0, 350))
    stemSvg += `<path class="stem" pathLength="1" style="--d:${Math.max(0, dl - 450)}ms" d="${d`M${b0.x} ${b0.y}Q${c0.x} ${c0.y} ${end.x} ${end.y}`}" fill="none" stroke="${G.fern}" stroke-width="0.95" stroke-linecap="round"/>`
    const td = TOPDOWN.has(it.form)
    const turn = focalPlan.spare(it)
    const angle = bunchRotation((it.tilt ?? 0) * (td ? 0.45 : 0.9), turn, td)
    const head = mixedHead(
      it,
      it.form,
      it.R ?? 1,
      it.col as BloomColour,
      fork,
      `${o.seed}:extra-head:${i}:${form}`,
    )
    const inner = `<g transform="translate(${f2(it.x)} ${f2(it.y)}) rotate(${f2(angle)})${td ? ' scale(1 .86)' : ''}">${head}</g>`
    body.push({
      z: it.back ? 3.4 : 4,
      rho: it.rho,
      s: `<g class="open" style="--d:${dl}ms" data-role="focal" data-form="${it.form}"${it.col ? ` data-colour="${(it.col as BloomColour).name}"` : ''}>${inner}</g>`,
    })
  })
  if (extraFocalForms.length) body.sort((a, b) => a.z - b.z || b.rho - a.rho)
  const ribbon = `<g data-role="ribbon" transform="translate(${B.x} ${B.y + 4})">${ribbonBow()}</g>`

  // frame the bouquet
  let x0 = B.x - 60
  let x1 = B.x + 60
  let y0 = B.y
  const y1 = B.y + 84
  items.forEach((it) => {
    const p = it.end || it
    const pad = it.role === 'greenery' ? 16 : it.role === 'line' ? 14 : (it.R || 12) + 4
    x0 = Math.min(x0, p.x - pad)
    x1 = Math.max(x1, p.x + pad)
    y0 = Math.min(y0, p.y - pad)
  })
  {
    const half = Math.max(B.x - x0, x1 - B.x) + 10
    let w = half * 2
    let h = y1 - y0 + 16
    if (w / h < 1.2) w = h * 1.2
    else h = w / 1.2
    x0 = B.x - w / 2
    y0 = y1 - h + 8
    x1 = w
    // y1 is reassigned to h in the original; here x1/y1 become width/height for the viewBox
  }
  const vbH = x1 / 1.2 // height derived from width
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f2(x0)} ${f2(y0)} ${f2(x1)} ${f2(vbH)}" stroke-opacity=".55" role="img" aria-label="Generated bouquet, ${o.seed}">` +
    `<g data-layer="cut-stems">${cutSvg}</g>` +
    body
      .filter((b) => b.z === 0)
      .map((b) => b.s)
      .join('') +
    `<g data-layer="stems">${stemSvg}</g>` +
    body
      .filter((b) => b.z > 0)
      .map((b) => b.s)
      .join('') +
    ribbon +
    `</svg>`

  // recipe & checks
  const tally = (role: string) => {
    const m: Record<string, { n: number; c: Set<string> }> = {}
    items
      .filter((i) => i.role === role)
      .forEach((i) => {
        m[i.form] = m[i.form] || { n: 0, c: new Set() }
        m[i.form].n++
        if (i.col) m[i.form].c.add((i.col as BloomColour).name)
      })
    return m
  }
  nFocal = items.filter((it) => it.role === 'focal').length
  shares = share()
  const blooms = items.filter((i) => i.role !== 'greenery')
  const oddDetail = (
    nFocal % 2 === 0 || nFocal > 1
      ? ['line', 'secondary', 'accent', 'filler']
      : ['focal', 'line', 'secondary', 'accent', 'filler']
  ).flatMap((r) => Object.values(tally(r)).map((v) => v.n))
  const used = [S.key, S.support, S.accent]
  let clash: [string, string] | null = null
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++) if (clashes(used[i], used[j])) clash = [used[i].name, used[j].name]
  const fMain = items.find((i) => i.role === 'focal')!
  const secR = items.filter((i) => i.role === 'secondary').map((i) => i.R!)
  const outF = (it: Item): number => {
    const k = sc * (fl.reach || 1)
    const n = (sh.near ? sh.near(it.th) : 0) * k
    const e = sh.env(it.th) * k
    return (it.rho - n) / (e - n)
  }
  const maxLine = Math.max(...items.filter((i) => i.role === 'line').map(outF))
  const maxOther = Math.max(
    ...items.filter((i) => i.role === 'focal' || i.role === 'secondary').map(outF),
  )
  const maxTilt = Math.max(
    ...items.filter((i) => i.role !== 'drape').map((i) => Math.abs(i.tilt || i.th)),
  )
  const mains = items.filter((i) => (i.role === 'focal' && !i.back) || i.role === 'secondary')
  let worst = 0
  for (let i = 0; i < mains.length; i++)
    for (let j = i + 1; j < mains.length; j++) {
      const a = mains[i]
      const b = mains[j]
      worst = Math.max(worst, 1 - Math.hypot(a.x - b.x, a.y - b.y) / (a.R! + b.R!))
    }
  const checks = [
    {
      ok: oddDetail.every((n) => n % 2 === 1),
      t: nFocal > 1 ? 'Odd numbers per variety (focal group excepted)' : 'Odd numbers per variety',
      v: oddDetail.join(' · '),
    },
    {
      ok: !clash,
      t: 'No banned colour pairs',
      v: clash ? clash.join(' with ') : 'none used',
    },
    {
      ok:
        Math.max(...secR) < fMain.R! &&
        Math.abs(fMain.th) < (sh === SHAPES.hogarth ? 22 : 15),
      t: 'Largest bloom central',
      v: `${Math.round(fMain.R!)} vs ${Math.round(Math.max(...secR))} px`,
    },
    {
      ok: maxLine >= maxOther,
      t: 'Line flowers set the outline',
      v: `line flowers reach ${Math.round(maxLine * 100)}% of the outline, main blooms ${Math.round(maxOther * 100)}%`,
    },
    {
      ok: shares.accent >= 0.04 && shares.accent <= 0.16,
      t: 'Accent near a tenth',
      v: Math.round(shares.accent * 100) + '%',
    },
    ...(nFocal === 3
      ? (() => {
          const [A, Bf, Cf] = items.filter((i) => i.role === 'focal')
          const corner = (P2: Item, Q: Item, R: Item) =>
            Math.round(
              Math.abs(
                ((Math.atan2(Q.y - P2.y, Q.x - P2.x) - Math.atan2(R.y - P2.y, R.x - P2.x)) /
                  D2R +
                  540) %
                  360 -
                  180,
              ),
            )
          const angs = [corner(A, Bf, Cf), corner(Bf, A, Cf), corner(Cf, A, Bf)]
          return [
            {
              ok: Math.min(...angs) >= 30 && Math.max(...angs) <= 115,
              t: 'Focal triangle is balanced',
              v: angs.join('° · ') + '°',
            },
          ]
        })()
      : []),
    ...(() => {
      let L = 0
      let Rt = 0
      blooms.forEach((i) => {
        const a =
          area(i) * (i.back ? 0.5 : 1)
        const f = Math.max(0, Math.min(1, 0.5 - (i.x - axis) / (2 * (i.R || 10))))
        L += a * f
        Rt += a * (1 - f)
      })
      const l = Math.round((100 * L) / (L + Rt))
      return [
        {
          ok:
            sh !== SHAPES.hogarth ? l >= 42 && l <= 58 : l >= 30 && l <= 70,
          t:
            sh === SHAPES.hogarth
              ? 'Balanced (asymmetric allows 30–70)'
              : 'Left and right balanced',
          v: `${l}% · ${100 - l}%`,
        },
      ]
    })(),
    {
      ok: worst <= 0.1,
      t: 'Main blooms keep their space',
      v: `worst overlap ${Math.max(0, Math.round(worst * 100))}%`,
    },
    {
      ok: maxTilt <= 95,
      t: 'Pointing to the sky',
      v: `steepest ${Math.round(maxTilt)}°`,
    },
  ]

  return {
    svg,
    S,
    items,
    shares,
    checks,
    recolour,
    tally,
    forms: { focalForm, lineForm, accForm, filForm, gForms },
    paths: (svg.match(/<(path|circle|ellipse)\b/g) || []).length,
    nF,
  }
}

export { generate, SHAPES, FLUSH, NAMES, B, GARLAND_SIZE }

/** Typed entry point for headless / package consumers. */
export function generateBouquet(options: GenerateOptions): GenerateResult {
  return generate(options)
}
