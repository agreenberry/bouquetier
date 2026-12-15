import type { ArtMeta, BloomKind, Piece, View } from '../types'
import { rngFrom, type Rng } from '../rng'
import type { Outline } from './outline'
import type { Resolved } from './options'
import { clampOut, curlsRight, droops, habit, MIN_OUT, outBy, turnTo } from './directions'
import { stemAt, stemCurve } from './stem'
import { artCorners, artDisc, artRim, stemmed } from './art'

/** One garland: a knot at `corner` (outline s) and arms walking the outline from it. */
export type GarlandSpec = { corner: number /* outline s */; normals: number[]; arms: { dir: 1 | -1; length: number }[]; t0: number; knot: number /* knot size multiplier, 1 = normal */ }

export const TUCK_KINDS: ReadonlySet<BloomKind> = new Set<BloomKind>(['rose', 'peony', 'cosmos', 'anemone', 'sweet pea', 'daisy'])
export const KNOT_KINDS: ReadonlySet<BloomKind> = new Set<BloomKind>(['rose', 'peony', 'cosmos', 'anemone', 'sweet pea'])

const SPIKES: ReadonlySet<string> = new Set(['hyacinth', 'snapdragon'])
const WISPS = ['tendril', 'buds', "queen anne's lace", 'larkspur', 'grass', 'sweet pea', 'snapdragon', 'tendril']
const TAILS = ['tendril', 'buds', "baby's breath", 'grass']
/** Kept no taller than its neighbours (see the end of garland). */
const SHORT = "baby's breath"
const D = Math.PI / 180
/** The shortest stem a tulip is drawn on (at reach 110, size 1). */
const TULIP_STEM = 30
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

type Grown = 'bloom' | 'greenery' | 'filler'
/** How far a symbol's drawn art reaches from its attach point (0,0): its farthest box corner, in symbol units. */
export const extentOf = ({ box: [x, y, w, h] }: ArtMeta): number => Math.hypot(Math.max(-x, x + w), Math.max(-y, y + h))

type Index = { byKind: Map<string, ArtMeta[]>; byKindView: Map<string, ArtMeta[]>; ext: Map<string, number> }
const indexes = new WeakMap<ArtMeta[], Index>()
function indexOf(meta: ArtMeta[]): Index {
  let ix = indexes.get(meta)
  if (ix) return ix
  ix = { byKind: new Map(), byKindView: new Map(), ext: new Map() }
  for (const m of meta) {
    const a = ix.byKind.get(m.kind) ?? []; a.push(m); ix.byKind.set(m.kind, a)
    const k = m.kind + '|' + m.view, b = ix.byKindView.get(k) ?? []; b.push(m); ix.byKindView.set(k, b)
    ix.ext.set(m.kind, Math.max(ix.ext.get(m.kind) ?? 0, extentOf(m)))
  }
  indexes.set(meta, ix)
  return ix
}

/** Where a piece starts: a free point (projected onto the outline) or a known outline distance + offset. */
type Spot = { x: number; y: number } | { s: number; lateral: number }
/** A piece before the planter decides its direction, place on the box, length and art. */
type Draft = {
  kind: string; color?: string; spot: Spot; len: number; scale?: number; z: number; delay: number
  group: Piece['group']; gn: number /* growth normal fed to habit */; normals: number[]; u: number
}
type Info = { gn: number; u: number }

/**
 * Port of the sketch's garland() (painted-v13 :646–741, plus the per-piece decisions of its render()),
 * generalised to walk any outline. Returns pieces as data; nothing is drawn here.
 */
export function garland(rng: Rng, spec: GarlandSpec, outline: Outline, o: Resolved, meta: ArtMeta[]): Piece[] {
  const ix = indexOf(meta)
  // Side stream, so render-only randomness never shifts the main sequence.
  const stemRng = rngFrom(`${o.seed}:stems@${Math.round(spec.corner)}`)
  const pieces: Piece[] = []
  const info = new Map<Piece, Info>()
  // the greenery dial: 0–2, 1 at the default, where every count and chance (and the draw order) is as before
  const gm = 2 * o.greenery, keepGreen = () => gm >= 1 || rng.chance(gm)

  const roleOf = (kind: string) => ix.byKind.get(kind)?.[0]?.role
  const listed = new Map<string, string | undefined>()
  for (const b of o.mix.blooms) if (b.color && !listed.get(b.kind)) listed.set(b.kind, b.color)
  for (const f of o.mix.fillers) if (f.color && !listed.get(f.kind)) listed.set(f.kind, f.color)
  const colorFor = (kind: string, given?: string) => given ?? listed.get(kind) ?? rng.pick(o.palette)

  const corner = outline.at(spec.corner)
  let dx = 0, dy = 0
  for (const n of spec.normals) { dx += Math.cos(n * D); dy += Math.sin(n * D) }
  const dl = Math.hypot(dx, dy)
  const diag = dl > 1e-9 ? Math.atan2(dy, dx) / D : spec.normals[0] ?? -90
  const inward = (k: number): [number, number] => [corner.x + Math.cos(diag * D) * k, corner.y + Math.sin(diag * D) * k]

  // anchor = outline distance + signed offset along that point's normal; at(s) + normal·lateral is the point.
  // Arm spots already know theirs, so only free points pay for a projection.
  const anchorOf = (sp: Spot): Piece['anchor'] => {
    if ('s' in sp) return { s: ((sp.s % outline.length) + outline.length) % outline.length, lateral: sp.lateral }
    const pr = outline.project(sp.x, sp.y), n = outline.at(pr.s).normal * D
    return { s: pr.s, lateral: (sp.x - pr.x) * Math.cos(n) + (sp.y - pr.y) * Math.sin(n) }
  }
  const pointOf = (a: Piece['anchor']): [number, number] => {
    const pt = outline.at(a.s), n = pt.normal * D
    return [pt.x + Math.cos(n) * a.lateral, pt.y + Math.sin(n) * a.lateral]
  }
  const placed = (sp: Spot): { x: number; y: number; anchor: Piece['anchor'] } => {
    const anchor = anchorOf(sp)
    if ('x' in sp) return { x: sp.x, y: sp.y, anchor }
    const [x, y] = pointOf(anchor)
    return { x, y, anchor }
  }
  const variant = (kind: string, view: View): ArtMeta | undefined => {
    const exact = ix.byKindView.get(kind + '|' + view)
    if (exact?.length) return rng.pick(exact)
    const any = (ix.byKind.get(kind) ?? []).filter((m) => !(kind === 'tulip' && m.view === 'top'))
    return any.length ? rng.pick(any) : undefined
  }
  /**
   * Overlap is how far art may reach into the box. A piece whose art reaches deeper is pushed back out
   * (never cropped): a stemmed head along a longer stem, anything else by moving it. Returns false when
   * the push would carry the art past the reach, and the piece should be dropped.
   */
  const settle = (p: Piece, m: ArtMeta): boolean => {
    /** The rim point deepest in the box, and how deep; skipped (depth 0) when a cheap bound shows it's clear. */
    const deepest = () => {
      // no rim point lies deeper than the box's centre does, plus its distance from it
      const c = artDisc(p, m)
      let deep = 0, px = 0, py = 0
      if (c.r - outline.signed(c.x, c.y) > o.overlap) for (const [x, y] of artRim(p, m)) {
        const d = outline.depth(x, y)
        if (d > deep) { deep = d; px = x; py = y }
      }
      return { deep, px, py }
    }
    let moved = false
    for (let k = 0; k < 4; k++) {
      const { deep, px, py } = deepest()
      if (deep <= o.overlap) break
      moved = true
      // the way out from the deepest point: the shortest way to the edge
      const pr = outline.project(px, py), dist = Math.hypot(pr.x - px, pr.y - py) || 1
      const ox = (pr.x - px) / dist, oy = (pr.y - py) / dist, sh = deep - o.overlap + .5
      if (stemmed(p, m)) {
        // the stem starts on the box, so only a longer stem carries the head out, and only while it
        // still grows out of the frame; else the piece can't fit
        const [ex, ey] = stemCurve(p).end, tx = ex + ox * sh - p.x, ty = ey + oy * sh - p.y
        const dir = Math.atan2(ty, tx) / D
        if (outBy(dir, p.normals) < MIN_OUT[p.role as Grown]) return false
        if (droops(dir, p.normals)) return false
        const len = Math.hypot(tx, ty)
        if (p.bend !== undefined && p.len > 0) p.bend *= len / p.len
        if (m.view !== 'top') p.rot += dir - p.dir
        p.dir = dir; p.len = len
      } else if (p.role === 'greenery' || p.role === 'filler') {
        // its stem is drawn in the art and its base touches the box, so it stays put and turns further out instead
        const n = p.normals.reduce((m, q) => (Math.abs(turnTo(p.dir, q)) < Math.abs(turnTo(p.dir, m)) ? q : m))
        const t = turnTo(p.dir, n)
        if (Math.abs(t) < 1) return false
        const step = Math.sign(t) * Math.min(Math.abs(t), 15)
        p.dir += step; p.rot += step; p.mirror = !curlsRight(p.dir, p.normals)
      } else {
        // a bed or a stemless head has no base to keep: it moves the shortest way out (off a corner, diagonally)
        p.x += ox * sh; p.y += oy * sh
        p.anchor = anchorOf({ x: p.x, y: p.y })
      }
    }
    if (moved && deepest().deep > o.overlap + 1) return false
    if (!(Math.max(...artCorners(p, m).map(([x, y]) => outline.outside(x, y))) <= 1.25 * o.reach + 1)) return false
    if (moved) p.anchor = anchorOf({ x: p.x, y: p.y })
    return true
  }
  /**
   * settle(), and when that fails a piece with no stem shrinks (up to twice) before it is dropped.
   */
  const fit = (p: Piece, m: ArtMeta): boolean => {
    const { x, y, anchor, dir, rot, mirror } = p
    for (let k = 0; k < 3; k++) {
      if (settle(p, m)) return true
      // an arm's bed shrunk would leave a gap in its run; one that won't fit sits by a corner the knot's bed covers
      if (stemmed(p, m) || p.group === 'bed') return false
      Object.assign(p, { x, y, anchor, dir, rot, mirror }); p.scale *= .8
    }
    return false
  }
  const extra = (kind: 'leaf' | 'fleck' | 'bed') => {
    const list = ix.byKind.get(kind)
    return list?.length ? rng.pick(list) : undefined
  }

  // Order (controller ruling 6): habit → clampOut → base onto the box → reach → art → bend.
  const add = (dr: Draft): Piece | undefined => {
    const role = roleOf(dr.kind) as Grown | undefined
    if (role !== 'bloom' && role !== 'greenery' && role !== 'filler') return undefined
    const entries = ix.byKind.get(dr.kind)!
    const normals = dr.normals.slice() // every piece owns its normals (layouts may mirror them in place)
    const dir = clampOut(habit(rng, role, dr.kind, dr.gn, normals), normals, MIN_OUT[role])

    // every stem starts on the box: its border, or just under it, never out in the open
    // A planter stem may start inside the box (render.ts draws stems only outside it, so a stem always comes out
    // of the box's edge). Art with its own stem drawn in sits on the edge, its base touching it.
    const whole = entries[0].length !== undefined // greenery and whole-piece filler; else a filler head
    const anchor = anchorOf(dr.spot)
    const lateral = whole ? clamp(anchor.lateral, -Math.min(2, o.overlap), 0) : clamp(anchor.lateral, -o.overlap, 0)
    anchor.lateral = lateral
    const [x, y] = pointOf(anchor)

    // reach: no drawn art grows farther than this from the box. A base up to 3px outside eats into
    // the 1.25·reach allowance (`room`, measured from the base), so the farthest point stays within it.
    const room = 1.25 * o.reach - Math.max(0, lateral)
    let scale = role === 'bloom' ? (dr.scale ?? 1) * o.size : o.size
    // a tulip only looks right held up on its stem, never as a head sitting on the box
    let len = Math.max(dr.len, dr.kind === 'tulip' ? TULIP_STEM : 0) * (o.reach / 110) * o.size
    let out = -Infinity
    for (const n of normals) out = Math.max(out, Math.cos((dir - n) * D))
    // a head sits on the tip: the kind's farthest art point (as drawn, ×1.08 for bloom heads) counts too.
    // A bloom head too big for the room shrinks a little; past that, and for filler heads (always at size), it is dropped.
    let head = 0
    if (!whole) {
      const unit = ix.ext.get(dr.kind)! * (role === 'bloom' ? 1.08 : 1)
      if (unit * scale > room) {
        if (role !== 'bloom' || room < .6 * unit * scale) return undefined
        scale = room / unit
      }
      head = unit * scale
    }
    if (out > .15) len = Math.min(len, Math.max(4, (o.reach - head) / out))
    // This is the last time len grows or is capped: after it, the art choice may only shrink len.
    len = Math.max(0, Math.min(len, room - head))
    if (dr.kind === 'tulip' && len < .6 * TULIP_STEM * o.size) return undefined

    let art: ArtMeta | undefined
    let mirror = false
    if (role === 'bloom') {
      const view: View = SPIKES.has(dr.kind) ? 'one' : len < 20 ? (rng.chance(.6) ? 'top' : 'three') : rng.pick<View>(['side', 'three', 'three'])
      art = variant(dr.kind, dr.kind === 'tulip' && view === 'top' ? 'side' : view)
    } else if (whole) {
      // greenery and whole-piece filler: the drawn variant whose length best fits, stretched a little
      const want = len / o.size
      let best = -Infinity, shortest = Infinity
      for (const m of entries) {
        const l = m.length ?? 0
        if (l <= want && l > best) best = l
        if (l < shortest) shortest = l
      }
      const L = best > 0 ? best : shortest
      // stretch up to 1.15; shrink as far as the reach needs (the drawn length never passes the cap, and the
      // whole drawn art, from its base, stays within the room), but a piece shrunk below .45 reads as a crumb: drop it
      art = rng.pick(entries.filter((m) => m.length === L))
      const ratio = Math.min(len / (L * o.size), room / (extentOf(art) * o.size))
      if (!(ratio >= .45)) return undefined
      scale = o.size * Math.min(ratio, 1.15)
      len = L * scale // ≤ the capped len, and consistent with scale
      mirror = !curlsRight(dir, normals) // curl away from the box, never back toward it
    } else {
      art = rng.pick(entries) // filler head (QA lace, baby's breath): planter stem, head always at size
      scale = o.size
    }
    if (!art) return undefined

    // stem bow; a stem lying near the edge bows outward so it never curls into the box
    let bend: number | undefined
    if (len > 0) {
      const coin = stemRng.chance(.5) ? 1 : -1
      const sign = outBy(dir, normals) < 25 ? (curlsRight(dir, normals) ? 1 : -1) : coin
      bend = sign * stemRng.range(.18, .34) * len
    }

    let rot = dir + 90
    if (art.view === 'top') rot = rng.range(-30, 30)

    const p: Piece = {
      art: art.id, role, kind: art.kind, x, y, dir, normals, len, rot, scale, mirror,
      // greenery always lies behind the flowers (render.ts draws z < 1 at the back), keeping its own order
      z: role === 'greenery' ? dr.z / 4 : dr.z, delay: dr.delay, group: dr.group, anchor,
    }
    if (role !== 'greenery' && dr.color !== undefined) p.color = dr.color
    if (bend !== undefined) p.bend = bend
    if (!fit(p, art)) return undefined
    pieces.push(p)
    info.set(p, { gn: dr.gn, u: dr.u })

    if (role === 'bloom') {
      if (p.len > 30 && rng.chance(Math.min(.8, .4 * gm))) {
        const t = rng.range(.35, .6), q = stemAt(p, t)
        // a leaf grows out of the box like greenery: the outward side of the stem (either, if both are), clamped
        const coin = rng.chance(.5) ? 1 : -1, sp = rng.range(35, 60)
        const a = q.angle + coin * sp, b = q.angle - coin * sp, ok = (d: number) => outBy(d, normals) >= MIN_OUT.leaf
        const ld = clampOut(ok(a) || !ok(b) && outBy(a, normals) >= outBy(b, normals) ? a : b, normals, MIN_OUT.leaf)
        const lm = extra('leaf'), ll = rng.range(14, 24)
        const leaf: Piece | undefined = lm && {
          art: lm.id, role: 'leaf', kind: 'leaf', x: q.x, y: q.y, dir: ld, normals: normals.slice(), len: 0, rot: ld + 90,
          scale: o.size * ll / Math.max(1, lm.box[3]), mirror: false, z: p.z, delay: p.delay + .4, group: 'stem-leaf', anchor: anchorOf(q),
        }
        // a leaf too deep in the box is left off rather than moved off its stem
        if (leaf && lm && artRim(leaf, lm).every(([x, y]) => outline.depth(x, y) <= o.overlap)) pieces.push(leaf)
      }
    }
    return p
  }

  /** A bed's scale: `sz` at the size dial, widened so the drawn bed spans at least `cover` px. */
  const bedScale = (m: ArtMeta, sz: number, cover: number) => Math.max(sz * o.size, cover / Math.max(1, m.box[2]))
  /** A leaf bed: an arm's (group 'bed', spaced along it) or a knot's (group 'knot', under its corner). */
  const bed = (sp: Spot, dir: number, normals: number[], sz: number, delay: number, cover = 0, group: 'bed' | 'knot' = 'bed') => {
    const m = extra('bed')
    if (!m) return
    const { x, y, anchor } = placed(sp)
    const p: Piece = {
      art: m.id, role: 'bed', kind: 'bed', x, y, dir, normals: normals.slice(), len: 0, rot: dir + 90, scale: bedScale(m, sz, cover), mirror: false,
      z: 1, delay, group, anchor,
    }
    if (fit(p, m)) pieces.push(p)
  }

  const knotMix = (() => {
    const k = o.mix.blooms.filter((b) => KNOT_KINDS.has(b.kind))
    return k.length ? k : o.mix.blooms.filter((b) => b.kind !== 'tulip')
  })()
  const tuckMix = o.mix.blooms.filter((b) => TUCK_KINDS.has(b.kind))
  const weighted = <T extends { weight: number }>(a: T[]) => rng.weighted(a, a.map((b) => b.weight))

  // the knot: the fullest blooms, greenery fanning behind, a bed of leaves under it all
  const knotBlooms = Math.round((3 + Math.round(3 * o.density)) * spec.knot)
  // A sharp corner gets a short diagonal baseline cutting across it, and the knot's blooms grow straight out of
  // that (diagonally), so a few flowers lean out of the corner while the arms grow straight off their edges.
  const sharp = spec.normals.length > 1 && Math.abs(turnTo(spec.normals[0], spec.normals[1])) >= 30
  for (let k = 0; k < knotBlooms && knotMix.length; k++) {
    const b = weighted(knotMix), color = colorFor(b.kind, b.color)
    const common = { kind: b.kind, color, len: rng.range(4, 22), scale: rng.range(.95, 1.15), z: 2 + rng.r(), delay: spec.t0 + rng.range(0, .3), group: 'knot' as const, u: 0 }
    if (sharp) {
      const [cx, cy] = inward(rng.range(-o.overlap * .5, 2)), t = rng.range(-22, 22) * o.size, px = -Math.sin(diag * D), py = Math.cos(diag * D)
      add({ ...common, spot: { x: cx + px * t, y: cy + py * t }, gn: diag, normals: [diag] })
    } else {
      const [cx, cy] = inward(rng.range(-o.overlap * .5, 12)), a = (diag + rng.range(-80, 80)) * D, r = rng.range(0, 26)
      add({ ...common, spot: { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }, gn: diag + rng.range(-60, 60) * .9, normals: spec.normals })
    }
  }
  for (let k = 0; k < Math.round((2 + 3 * o.density) * gm) && o.mix.greens.length; k++) {
    const kind = rng.pick(o.mix.greens), [cx, cy] = inward(rng.range(-4, 10)), gn = diag + rng.range(-85, 85) * .9
    add({ kind, spot: { x: cx, y: cy }, len: rng.range(55, 95), z: rng.r() * 1.2, delay: spec.t0 + rng.range(0, .4), group: 'knot', gn, normals: spec.normals, u: 0 })
  }
  for (let k = 0; k < 3; k++) {
    const [cx, cy] = inward(rng.range(-6, 6))
    bed({ x: cx + rng.range(-14, 14), y: cy + rng.range(-14, 14) }, diag + rng.range(-70, 70), spec.normals, 1.1, spec.t0 + rng.range(.1, .4), 0, 'knot')
  }

  // the arms: a garland walks the outline from the knot and thins toward its end
  const avail = new Set<string>([...o.mix.greens, ...o.mix.fillers.map((f) => f.kind), ...o.mix.blooms.map((b) => b.kind)])
  const tails = TAILS.filter((k) => avail.has(k) && roleOf(k) !== 'bloom')
  // arm bed slots the greenery dial skips: once tuck() exists, a band of tucks spans each slot's bed width instead.
  // The slot is measured with the widest bed art, so skipping a bed spends no draw on picking one.
  const gaps: { arm: number; from: number; to: number; delay: number }[] = []
  const wideBed = ix.byKind.get('bed')?.reduce((a, m) => (m.box[2] > a.box[2] ? m : a))
  const armBedSz = (u: number) => 2.8 - .5 * Math.min(1, u)
  for (const [ai, arm] of spec.arms.entries()) {
    if (!(arm.length > 0)) continue
    const sOf = (s: number) => spec.corner + arm.dir * s
    const at = (s: number) => {
      const pt = outline.at(sOf(s))
      return { ...pt, ad: arm.dir > 0 ? pt.along : pt.along + 180 }
    }
    let s = 20
    while (s < arm.length) {
      const u = s / arm.length, sf = 1 - .55 * u
      const lateral = rng.range(-o.overlap * .85, 8 + 14 * sf)
      const n = at(s).normal
      const d = spec.t0 + u * 1.5 + rng.range(0, .3)
      const base = { spot: { s: sOf(s), lateral }, delay: d, group: 'arm' as const, gn: n, normals: [n], u }
      if (rng.chance(.5 * (1 - u) + .18)) {
        if (o.mix.blooms.length) {
          const b = weighted(o.mix.blooms)
          add({ ...base, kind: b.kind, color: colorFor(b.kind, b.color), len: rng.range(6, 20 + 26 * o.wildness) * sf, scale: (.72 + .35 * sf) * rng.range(.9, 1.1), z: 1.6 + rng.r() * 1.4 })
        }
      } else if (o.mix.fillers.length && rng.chance(.85)) {
        const f = rng.pick(o.mix.fillers)
        add({ ...base, kind: f.kind, color: colorFor(f.kind, f.color), len: rng.range(45, 75) * (.6 + .5 * sf), z: .8 + rng.r() * 1.8 })
      }
      const greens = (keepGreen() ? 1 : 0) + (rng.chance(.15 * gm) ? 1 : 0)
      for (let g = 0; g < greens && o.mix.greens.length; g++) {
        const kind = rng.pick(o.mix.greens)
        add({ ...base, kind, spot: { s: sOf(s) + rng.range(-6, 6), lateral: lateral + rng.range(-6, 6) }, len: rng.range(36, 64) * (.6 + .5 * sf), z: rng.chance(.25) ? 2.4 + rng.r() : rng.r() * 1.8, delay: d + rng.range(-.1, .2) })
      }
      s += (40 - 22 * o.density) * (.75 + .5 * sf) * rng.range(.8, 1.15)
    }
    // the leaf bed runs the whole arm, a little past the last bloom
    // spacing and width both scale with size; each bed is widened to overlap the next by 15%
    for (let b = 6, step = rng.range(40, 52) * o.size; b < arm.length + 20; b += step, step = rng.range(40, 52) * o.size) {
      const lateral = rng.range(-o.overlap * .6, 6), u = b / arm.length
      const pt = at(b), delta = turnTo(pt.normal, pt.ad)
      if (tuckMix.length && !keepGreen()) {
        const w = wideBed ? bedScale(wideBed, armBedSz(u), step * 1.15) * wideBed.box[2] : step * 1.15 // the bed's width
        // the band stops 10 px past the arm: its heads, drawn centred on their point, reach about as far as the last beds
        gaps.push({ arm: ai, from: b - w / 2, to: Math.min(b + w / 2, arm.length + 10), delay: spec.t0 + u * 1.5 + rng.range(.1, .3) })
        continue
      }
      bed({ s: sOf(b), lateral }, pt.normal + delta * rng.range(.1, .6) + rng.range(-30, 30), [pt.normal], armBedSz(u), spec.t0 + u * 1.5 + rng.range(.1, .3), step * 1.15)
    }
    // the garland trails off along the edge (or hangs, under a bottom edge)
    for (let k = 0; k < 2 && tails.length; k++) {
      const ss = arm.length + k * 14, n = at(ss).normal
      const kind = rng.pick(tails)
      if (roleOf(kind) === 'greenery' && !keepGreen()) continue
      add({ kind, color: roleOf(kind) === 'filler' ? colorFor(kind) : undefined, spot: { s: sOf(ss), lateral: 4 }, len: rng.range(40, 62), z: 1.5, delay: spec.t0 + 1.6 + k * .15, group: 'tail', gn: n, normals: [n], u: 1 })
    }
  }

  // tucked blooms: stemless heads that fill the gaps and sit a little on top
  const heads: [number, number][] = []
  for (const p of pieces) if (p.role === 'bloom') heads.push([p.x + Math.cos(p.dir * D) * p.len, p.y + Math.sin(p.dir * D) * p.len])
  const clear = (x: number, y: number, r: number) => heads.every(([hx, hy]) => Math.hypot(hx - x, hy - y) > r)
  /** Returns the head's drawn width (its box's shorter side × scale), 0 if nothing was placed. */
  // so many stemless blooms per length of arm (plus a few at the knot): more as density rises, and more as greenery
  // falls, since they fill the places greens would
  const armsLength = spec.arms.reduce((t, a) => t + Math.max(0, a.length), 0)
  let tucksLeft = Math.round((armsLength / 45) * (.6 + .8 * o.density) * (2 - Math.min(1, o.greenery * 2)) * Math.max(1, spec.knot)) + 3
  const tuck = (sp: Spot, gn: number, normals: number[], sz: number, delay: number): number => {
    if (!tuckMix.length || tucksLeft <= 0) return 0
    const b = weighted(tuckMix), color = colorFor(b.kind, b.color), z = 3.2 + rng.r() * .5
    const dir = clampOut(habit(rng, 'bloom', b.kind, gn, normals), normals, 0)
    const art = variant(b.kind, rng.chance(.65) ? 'top' : 'three')
    if (!art) return 0
    const { x, y, anchor } = placed(sp)
    const rot = art.view === 'top' ? rng.range(-40, 40) : dir + 90
    // reach: a tuck has no stem to shorten and is drawn centred on its point, so it reaches as far past the point as its
    // box's farthest corner from its centre. Too big for the room left there, it shrinks a little, as a bloom head does;
    // past that it is dropped.
    const [bx, by, bw, bh] = art.box, [cx, cy] = art.center
    const half = Math.hypot(Math.max(cx - bx, bx + bw - cx), Math.max(cy - by, by + bh - cy))
    const room = 1.25 * o.reach - outline.outside(x, y)
    let scale = sz * o.size
    if (half * scale > room) {
      if (room < .6 * half * scale) return 0
      scale = room / half
    }
    const p: Piece = { art: art.id, role: 'bloom', kind: b.kind, x, y, dir, normals: normals.slice(), len: 0, rot, scale, mirror: false, z, delay, group: 'tuck', anchor }
    if (color !== undefined) p.color = color
    if (!fit(p, art)) return 0
    pieces.push(p)
    tucksLeft--
    heads.push([p.x, p.y])
    return Math.min(art.box[2], art.box[3]) * p.scale
  }
  // filling the gap is the point, so no clear(): heads spaced at .7 of their width, staggered across the bed's
  // lateral range; one band per arm, so neighbouring slots (whose beds overlapped) don't double up.
  // Toward the arm's end the band tapers like the arm's own tucks: smaller heads in a narrower band. The arm's
  // stem bases don't narrow, so the heads close up a little (spacing × √taper) to keep them covered.
  let band = -1, reached = -Infinity
  const lo = -o.overlap * .6, mid = (lo + 6) / 2
  for (const g of gaps) {
    if (g.arm !== band) { band = g.arm; reached = -Infinity }
    const { dir, length } = spec.arms[g.arm]
    let b = Math.max(g.from, reached)
    while (b < g.to) {
      const taper = 1 - .35 * clamp(b / length, 0, 1)
      const sp = { s: spec.corner + dir * b, lateral: mid + (rng.range(lo, 6) - mid) * taper }, n = outline.at(sp.s).normal
      b += .7 * Math.sqrt(taper) * (tuck(sp, n, [n], rng.range(.6, .8) * taper, g.delay) || 30 * o.size)
    }
    reached = b
  }
  for (let k = 0; k < 3 + Math.round(2 * o.density); k++) {
    const [cx, cy] = inward(rng.range(-o.overlap * .4, 18)), a = rng.range(0, Math.PI * 2), r = rng.range(14, 34)
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
    if (clear(x, y, 18)) tuck({ x, y }, diag, spec.normals, rng.range(.62, .82), spec.t0 + rng.range(.6, 1))
  }
  for (const arm of spec.arms) {
    if (!(arm.length > 0)) continue
    for (let s = 20; s < arm.length * .92; s += rng.range(14, 20)) {
      const lateral = rng.range(-o.overlap * .5, 14 * (1 - s / arm.length) + 6)
      const sp = { s: spec.corner + arm.dir * s, lateral }, a = anchorOf(sp), [x, y] = pointOf(a), n = outline.at(a.s).normal
      if (clear(x, y, 22 - 8 * o.density) && rng.chance(.7 + .25 * o.density))
        tuck(sp, n, [n], rng.range(.45, .7) * (1 - .35 * s / arm.length), spec.t0 + (s / arm.length) * 1.5 + rng.range(.7, 1))
    }
  }

  // no bare bases: a stem that couldn't start on the box gets a bloom over its base.
  // A base lies |lateral| from its outline point, so only a deep inward offset (a concave
  // shape, a thin box) can leave it outside by more than 5; skip the rest without measuring.
  for (const p of pieces.slice()) {
    const i = info.get(p)
    if (i && p.anchor.lateral < -5 && outline.outside(p.x, p.y) > 5) tuck(p.anchor, i.gn, p.normals, .55, p.delay + .3)
  }

  // wisps: longer, looser stems that start from inside a bunch (never from a lone end)
  const wispKinds = WISPS.filter((k) => avail.has(k))
  const homes = pieces.filter((p) => { const i = info.get(p); return i !== undefined && i.u < .6 })
  const wisps = Math.round(8 * o.wildness)
  for (let k = 0; k < wisps && homes.length && wispKinds.length; k++) {
    const h = rng.pick(homes), kind = rng.pick(wispKinds), hi = info.get(h)!
    if (roleOf(kind) === 'greenery' && !keepGreen()) continue
    add({ kind, color: roleOf(kind) === 'greenery' ? undefined : colorFor(kind), spot: h.anchor, len: rng.range(80, 140) * (.5 + o.wildness), scale: .8, z: 1.4 + rng.r(), delay: h.delay + .5, group: 'wisp', gn: hi.gn, normals: h.normals, u: hi.u })
  }

  // a stemless bloom must overlap the arrangement (a bed, greenery, a stemmed bloom or filler), never lie alone as if
  // fallen off its stem; touching only other stemless blooms doesn't count. Box shapes stand in for the art: the
  // tuck's inscribed circle (a little inside it), against the other piece's rounded box rim and centre.
  const metaOf = new Map(meta.map((m) => [m.id, m]))
  const held = pieces.filter((q) => q.group !== 'tuck' && q.role !== 'fleck').map((q) => {
    const m = metaOf.get(q.art)!, d = artDisc(q, m), pts: [number, number][] = [[d.x, d.y], ...artRim(q, m)]
    // a planter stem holds a bloom too, where it shows (outside the box)
    if (stemmed(q, m)) for (let k = 0; k <= 6; k++) {
      const a = stemAt(q, k / 6)
      if (outline.signed(a.x, a.y) >= 0) pts.push([a.x, a.y])
    }
    let r = d.r
    for (const [x, y] of pts) r = Math.max(r, Math.hypot(x - d.x, y - d.y))
    return { d: { x: d.x, y: d.y, r }, pts }
  })
  const lone = new Set(pieces.filter((t) => {
    if (t.group !== 'tuck') return false
    const m = metaOf.get(t.art)!, c = artDisc(t, m), rt = (Math.min(m.box[2], m.box[3]) / 2) * t.scale * .85
    return !held.some(({ d, pts }) => Math.hypot(d.x - c.x, d.y - c.y) < rt + d.r && pts.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < rt))
  }))
  if (lone.size) pieces.splice(0, pieces.length, ...pieces.filter((p) => !lone.has(p)))

  // baby's breath stands no taller than the tallest plant beside it (a tall cloud on its own pulls the eye):
  // first a shorter stem, then a smaller cloud
  const byId = metaOf
  const far = (p: Piece, m: ArtMeta) => Math.max(...artCorners(p, m).map(([x, y]) => outline.outside(x, y)))
  const deep = (p: Piece, m: ArtMeta) => Math.max(...artRim(p, m).map(([x, y]) => outline.depth(x, y)))
  const near = 80 * o.size
  for (const p of pieces) {
    if (p.kind !== SHORT || !(p.len > 4)) continue
    const m = byId.get(p.art)!
    let target = 0
    for (const q of pieces) {
      if (q.kind === SHORT || (q.role !== 'bloom' && q.role !== 'filler' && q.role !== 'greenery')) continue
      if (Math.hypot(q.x - p.x, q.y - p.y) < near) target = Math.max(target, far(q, byId.get(q.art)!))
    }
    if (far(p, m) <= target) continue
    // the longest stem that stands no taller, else the shortest the overlap allows
    const len0 = p.len, bend0 = p.bend ?? 0, at = (len: number) => { p.len = len; p.bend = bend0 * (len / len0) }
    let best = len0
    for (let k = 1; k <= 12; k++) {
      const len = len0 - (k / 12) * (len0 - 4)
      at(len)
      if (deep(p, m) > o.overlap) break
      best = len
      if (far(p, m) <= target) break
    }
    at(best)
    // still taller on the shortest stem: the cloud itself shrinks, to three quarters at most
    const sc0 = p.scale
    for (let k = 1; k <= 5 && far(p, m) > target; k++) {
      p.scale = sc0 * (1 - .05 * k)
      if (deep(p, m) > o.overlap) { p.scale = sc0 * (1 - .05 * (k - 1)); break }
    }
  }
  return pieces
}
