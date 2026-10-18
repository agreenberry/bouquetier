/* Bloom heads and along-stem forms. Florist construction comments preserved from the legacy app. */
import type { BloomColour } from './colour'
import { G, deepOf, hue, mix, INK } from './colour'
import { D2R, f2, d, qpt, qtan, clampUp, petalD, P, CIR, line } from './geometry'
import type { Rng } from './rng'
import type { Point } from './types'

/* ---------- bloom heads (local coordinates, centre at 0,0) ---------- */

function sepals(R: number, rng: Rng): string {
  let s = ''
  for (const a of [-105, 105])
    s += P(
      petalD(R * 0.55, R * 0.17, 'point'),
      G.fern,
      G.stem,
      0.5,
      'leaf',
      `rotate(${f2(a + rng.range(-12, 12))})`,
    )
  return s
}

function centreFor(c: BloomColour, rng: Rng): string {
  const h = hue(c.hex)
  if (c.id.startsWith('butter') || c.id.startsWith('marigold'))
    return rng.pick([G.stem, '#A3303E'])
  if (h === null) return '#F4D57E'
  if (h > 180 && h < 300) return rng.pick(['#F4D57E', '#EFA33E'])
  return rng.pick([G.stem, '#F4D57E'])
}

type HeadFn = (R: number, c: BloomColour, rng: Rng) => string

const HEADS: Record<string, HeadFn> = {
  peony(R, c, rng) {
    let s = sepals(R, rng)
    const dp = deepOf(c)
    const layers: [number, number, number, number][] = [
      [9, 1, 0.58, 0],
      [8, 0.78, 0.52, 0.15],
      [7, 0.56, 0.46, 0.28],
      [5, 0.34, 0.38, 0.4],
    ]
    layers.forEach(([n, lf, wf, lt]) => {
      const off = rng.range(0, 360)
      for (let i = 0; i < n; i++) {
        const L = R * lf * rng.range(0.88, 1.06)
        const fill = mix(c.hex, '#FFFFFF', Math.max(0, lt + rng.range(-0.06, 0.06)))
        s += P(
          petalD(L, L * wf, 'round'),
          fill,
          mix(dp, fill, 0.2),
          0.6,
          'petal',
          `rotate(${f2(off + (i * 360) / n + rng.range(-8, 8))})`,
        )
      }
    })
    for (let i = 0; i < 7; i++) {
      const a = rng.range(0, 6.283)
      const r = rng.range(0, R * 0.1)
      s += CIR(Math.cos(a) * r, Math.sin(a) * r, R * 0.035, '#F4D57E', '#C99A3A', 0.4, 'centre')
    }
    return s
  },

  ranunculus(R, c, rng) {
    let s = sepals(R, rng)
    const dp = deepOf(c)
    for (let k = 0; k < 6; k++) {
      const lf = 1 - k * 0.15
      const n = Math.max(4, 9 - k)
      const off = k * 37 + rng.range(0, 20)
      const base = k < 3 ? mix(c.hex, '#FFFFFF', 0.04 + k * 0.07) : mix(c.hex, dp, (k - 2) * 0.12)
      for (let i = 0; i < n; i++) {
        const L = R * lf * rng.range(0.94, 1.04)
        const fill = mix(base, '#FFFFFF', rng.range(0, 0.07))
        s += P(
          petalD(L, L * 0.72, 'round'),
          fill,
          mix(dp, fill, 0.2),
          0.55,
          'petal',
          `rotate(${f2(off + (i * 360) / n)})`,
        )
      }
    }
    return s + CIR(0, 0, R * 0.08, mix(G.fern, c.hex, 0.3), G.stem, 0.5, 'centre')
  },

  anemone(R, c, rng) {
    let s = sepals(R, rng)
    const dp = deepOf(c)
    const off = rng.range(0, 60)
    for (let i = 0; i < 6; i++) {
      const a = off + i * 60 + rng.range(-7, 7)
      const L = R * rng.range(0.92, 1.04)
      const fill = mix(c.hex, '#FFFFFF', rng.range(0, 0.14))
      s += P(
        petalD(L, L * 0.78, 'round'),
        fill,
        mix(dp, fill, 0.2),
        0.6,
        'petal',
        `rotate(${f2(a)})`,
      )
      for (const v of [-0.18, 0.18])
        s += P(
          d`M0 ${-L * 0.3}Q${L * v} ${-L * 0.6} ${L * v * 1.3} ${-L * 0.82}`,
          'none',
          mix(dp, fill, 0.5),
          0.4,
          'vein',
          `rotate(${f2(a)})`,
        )
    }
    const eye = c.id.startsWith('crimson') ? G.stem : INK
    s +=
      CIR(0, 0, R * 0.26, eye, eye, 0.4, 'centre') +
      CIR(0, 0, R * 0.12, mix(eye, '#8BA0D2', 0.3), 'none', 0, 'centre')
    for (let i = 0; i < 20; i++) {
      const a = i * 18 * D2R
      s += CIR(Math.cos(a) * R * 0.34, Math.sin(a) * R * 0.34, R * 0.03, eye, 'none', 0, 'centre')
    }
    return s
  },

  cosmos(R, c, rng) {
    let s = ''
    const dp = deepOf(c)
    const off = rng.range(0, 45)
    for (let i = 0; i < 8; i++) {
      const a = off + i * 45 + rng.range(-5, 5)
      const L = R * rng.range(0.9, 1.04)
      const fill = mix(c.hex, '#FFFFFF', rng.range(0, 0.16))
      s += P(
        petalD(L, L * 0.4, 'notch'),
        fill,
        mix(dp, fill, 0.2),
        0.55,
        'petal',
        `rotate(${f2(a)})`,
      )
      for (const v of [-0.12, 0, 0.12])
        s += P(
          d`M0 ${-L * 0.25}L${L * v} ${-L * 0.8}`,
          'none',
          mix(dp, fill, 0.45),
          0.35,
          'vein',
          `rotate(${f2(a)})`,
        )
    }
    const ctr = centreFor(c, rng)
    s += CIR(0, 0, R * 0.2, ctr, line(ctr), 0.5, 'centre')
    for (let i = 0; i < 9; i++) {
      const a = rng.range(0, 6.283)
      const r = rng.range(0, R * 0.13)
      s += CIR(Math.cos(a) * r, Math.sin(a) * r, R * 0.025, line(ctr), 'none', 0, 'centre')
    }
    return s
  },

  daisy(R, c, rng) {
    let s = ''
    const pet = mix(c.hex, '#FFFFFF', 0.6)
    const off = rng.range(0, 22)
    for (let i = 0; i < 16; i++) {
      const L = R * rng.range(0.88, 1.05)
      s += P(
        petalD(L, L * 0.16, 'round'),
        pet,
        mix(deepOf(c), pet, 0.35),
        0.45,
        'petal',
        `rotate(${f2(off + i * 22.5)})`,
      )
    }
    s += CIR(0, 0, R * 0.24, '#F4D57E', '#C99A3A', 0.5, 'centre')
    for (let i = 0; i < 14; i++) {
      const a = rng.range(0, 6.283)
      const r = rng.range(0, R * 0.18)
      s += CIR(Math.cos(a) * r, Math.sin(a) * r, R * 0.025, '#EFA33E', 'none', 0, 'centre')
    }
    return s
  },

  tulip(R, c, rng) {
    const dp = deepOf(c)
    const back = mix(c.hex, dp, 0.25)
    const f1 = mix(c.hex, '#FFFFFF', rng.range(0, 0.08))
    const fr = mix(c.hex, '#FFFFFF', 0.18)
    return (
      P(
        d`M0 ${R * 0.5}C${R * 0.55} ${R * 0.35} ${R * 0.5} ${-R * 0.55} ${R * 0.12} ${-R * 0.95}C0 ${-R * 0.75} 0 ${-R * 0.75} ${-R * 0.12} ${-R * 0.95}C${-R * 0.5} ${-R * 0.55} ${-R * 0.55} ${R * 0.35} 0 ${R * 0.5}Z`,
        back,
        line(back),
        0.6,
        'petal',
      ) +
      P(
        d`M${R * 0.05} ${R * 0.55}C${-R * 0.6} ${R * 0.5} ${-R * 0.72} ${-R * 0.25} ${-R * 0.42} ${-R * 0.82}C${-R * 0.2} ${-R * 0.5} ${R * 0.02} ${-R * 0.2} ${R * 0.12} ${R * 0.1}Z`,
        f1,
        line(f1),
        0.6,
        'petal',
      ) +
      P(
        d`M${-R * 0.05} ${R * 0.55}C${R * 0.6} ${R * 0.5} ${R * 0.72} ${-R * 0.25} ${R * 0.42} ${-R * 0.82}C${R * 0.2} ${-R * 0.5} ${-R * 0.02} ${-R * 0.2} ${-R * 0.12} ${R * 0.1}Z`,
        fr,
        line(fr),
        0.6,
        'petal',
      )
    )
  },
}

const TOPDOWN: Set<string> = new Set(['peony', 'ranunculus', 'anemone', 'cosmos', 'daisy'])

/* ---------- forms that grow along a stem (global coordinates) ---------- */

function spike(
  b0: Point,
  c0: Point,
  t0: Point,
  sz: number,
  col: BloomColour,
  rng: Rng,
  kind: string,
): string {
  let s = ''
  if (kind === 'veronica') {
    const n = 30
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const t = 0.52 + 0.48 * u
      const p = qpt(b0, c0, t0, t)
      const a = qtan(b0, c0, t0, t)
      const pr = (a + 90) * D2R
      const z = sz * (1 - 0.65 * u) * 0.34
      const o = rng.range(-1, 1) * z * 1.3
      const fill = mix(col.hex, '#FFFFFF', u * 0.35 + rng.range(0, 0.08))
      const x = p.x + Math.cos(pr) * o
      const y = p.y + Math.sin(pr) * o
      s += `<ellipse class="petal" cx="${f2(x)}" cy="${f2(y)}" rx="${f2(z * 0.55)}" ry="${f2(z)}" fill="${fill}" stroke="${line(fill)}" stroke-width=".35" transform="rotate(${f2(a + 90 + rng.range(-25, 25))} ${f2(x)} ${f2(y)})"/>`
    }
    return s
  }
  const n = rng.int(9, 13)
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const t = 0.5 + 0.5 * u
    const p = qpt(b0, c0, t0, t)
    const a = qtan(b0, c0, t0, t)
    const pr = (a + 90) * D2R
    const side = i % 2 ? 1 : -1
    const z = sz * (1 - 0.6 * u) * 0.42
    const x = p.x + Math.cos(pr) * side * z * 0.5
    const y = p.y + Math.sin(pr) * side * z * 0.5
    if (u > 0.78) {
      const fill = mix(col.hex, G.fern, 0.3)
      s += P(
        petalD(z * 1.6, z * 0.55, 'point'),
        fill,
        line(fill),
        0.4,
        'bud',
        `translate(${f2(x)} ${f2(y)}) rotate(${f2(clampUp(a + 90 + side * 18))})`,
      )
    } else {
      const rot = rng.range(0, 72)
      let g = ''
      for (let k = 0; k < 5; k++) {
        const fill = mix(col.hex, '#FFFFFF', rng.range(0, 0.15) + u * 0.18)
        g += P(petalD(z, z * 0.62, 'round'), fill, line(fill), 0.4, 'petal', `rotate(${f2(rot + k * 72)})`)
      }
      g += CIR(0, 0, z * 0.22, mix(deepOf(col), INK, 0.3), 'none', 0, 'centre')
      s += `<g transform="translate(${f2(x)} ${f2(y)})">${g}</g>`
    }
  }
  return s
}

function filler(
  x: number,
  y: number,
  R: number,
  col: BloomColour | null,
  rng: Rng,
  kind: string,
  dir: number,
): string {
  let s = ''
  const dot = col ? mix(col.hex, '#FFFFFF', 0.35) : '#FFFFFF'
  const st = col ? line(dot) : '#AEB8CC'
  if (kind === 'yarrow') {
    const top = { x, y: y - R * 0.25 }
    for (let i = 0; i < 8; i++) {
      const a = (-160 + i * 20 + rng.range(-6, 6)) * D2R
      s += P(
        d`M${x} ${y + R * 0.2}L${top.x + Math.cos(a) * R * 0.7} ${top.y + Math.sin(a) * R * 0.35}`,
        'none',
        G.fern,
        0.45,
        'stem',
      )
    }
    for (let i = 0; i < 34; i++) {
      const a = rng.range(Math.PI, 2 * Math.PI)
      const r = Math.sqrt(rng.r()) * R
      s += CIR(
        top.x + Math.cos(a) * r,
        top.y + Math.sin(a) * r * 0.45,
        R * 0.065,
        mix(dot, '#FFFFFF', rng.range(0, 0.2)),
        st,
        0.3,
        'petal',
      )
    }
    return s
  }
  const nb = rng.int(3, 4)
  for (let b = 0; b < nb; b++) {
    const a = (dir - 90 + rng.range(-55, 55)) * D2R
    const L = R * rng.range(0.6, 1)
    const ex = x + Math.cos(a) * L
    const ey = y + Math.sin(a) * L
    s += P(d`M${x} ${y}L${ex} ${ey}`, 'none', G.fern, 0.45, 'stem')
    for (let k = 0; k < 3; k++) {
      const a2 = a + rng.range(-0.7, 0.7)
      const L2 = R * rng.range(0.2, 0.38)
      const cx = ex + Math.cos(a2) * L2
      const cy = ey + Math.sin(a2) * L2
      s += P(d`M${ex} ${ey}L${cx} ${cy}`, 'none', G.fern, 0.35, 'stem')
      for (let m = 0; m < rng.int(3, 5); m++)
        s += CIR(cx + rng.range(-3, 3), cy + rng.range(-3, 3), rng.range(1.5, 2.3), dot, st, 0.35, 'petal')
    }
  }
  return s
}

function accentHead(R: number, c: BloomColour, rng: Rng, kind: string): string {
  let s = ''
  const dp = deepOf(c)
  if (kind === 'berries') {
    const n = rng.int(3, 5)
    for (let i = 0; i < n; i++) {
      const a = (-150 + (i * 120) / (n - 1 || 1)) * D2R
      const r = R * 0.55
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      s +=
        P(d`M0 ${R * 0.4}L${x} ${y}`, 'none', G.stem, 0.45, 'stem') +
        CIR(x, y, R * 0.3, mix(c.hex, '#FFFFFF', rng.range(0, 0.1)), line(c.hex), 0.5, 'berry') +
        CIR(x - R * 0.1, y - R * 0.1, R * 0.07, '#FFFFFF', 'none', 0, 'shine')
    }
    return s
  }
  if (kind === 'buds') {
    s += P(petalD(R * 1.4, R * 0.5, 'point'), mix(c.hex, '#FFFFFF', 0.06), dp, 0.5, 'bud')
    for (const a of [-28, 28])
      s += P(petalD(R * 0.75, R * 0.22, 'point'), G.fern, G.stem, 0.4, 'leaf', `rotate(${a})`)
    return s
  }
  for (let j = 0; j < 3; j++) {
    const ox = (j - 1) * R * 0.62
    const oy = j === 1 ? -R * 0.45 : 0
    const rot = rng.range(0, 72)
    let g = ''
    for (let k = 0; k < 5; k++) {
      const fill = mix(c.hex, '#FFFFFF', rng.range(0, 0.15))
      g += P(petalD(R * 0.4, R * 0.3, 'round'), fill, line(fill), 0.4, 'petal', `rotate(${f2(rot + k * 72)})`)
    }
    s += `<g transform="translate(${f2(ox)} ${f2(oy)})">${g}${CIR(0, 0, R * 0.1, '#F4D57E', 'none', 0, 'centre')}</g>`
  }
  return s
}

function wisp(
  b0: Point,
  c0: Point,
  t0: Point,
  R: number,
  col: BloomColour | null,
  rng: Rng,
): string {
  let s = ''
  const n = rng.int(4, 6)
  const pet = col ? col.hex : '#FFFFFF'
  const ctr = col ? mix(col.hex, INK, 0.35) : '#F4D57E'
  const bloom = (x: number, y: number, r: number): string => {
    let g = ''
    const rot = rng.range(0, 72)
    for (let k = 0; k < 5; k++) {
      const f = mix(pet, '#FFFFFF', rng.range(0, 0.15))
      g += P(petalD(r, r * 0.7, 'round'), f, line(f), 0.3, 'petal', `rotate(${f2(rot + k * 72)})`)
    }
    return `<g transform="translate(${f2(x)} ${f2(y)})">${g}${CIR(0, 0, r * 0.28, ctr, 'none', 0, 'centre')}</g>`
  }
  for (let i = 0; i < n; i++) {
    const t = 0.55 + (0.42 * i) / (n - 1)
    const p = qpt(b0, c0, t0, t)
    const a = qtan(b0, c0, t0, t)
    const side = i % 2 ? 1 : -1
    const ang = clampUp(a + 90 + side * rng.range(35, 60)) - 90
    const L = R * rng.range(0.6, 1.1)
    const e: Point = { x: p.x + Math.cos(ang * D2R) * L, y: p.y + Math.sin(ang * D2R) * L }
    s +=
      P(d`M${p.x} ${p.y}L${e.x} ${e.y}`, 'none', G.fern, 0.4, 'stem') +
      bloom(e.x, e.y, R * rng.range(0.2, 0.27))
  }
  return s + bloom(t0.x, t0.y, R * 0.26)
}

function greenery(
  b0: Point,
  c0: Point,
  t0: Point,
  rng: Rng,
  kind: string,
  cu: (a: number) => number = clampUp,
): string {
  let s = P(
    d`M${b0.x} ${b0.y}Q${c0.x} ${c0.y} ${t0.x} ${t0.y}`,
    'none',
    G.stem,
    0.9,
    'stem',
  )
  if (kind === 'fern') {
    const n = rng.int(11, 15)
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const t = 0.32 + 0.66 * u
      const p = qpt(b0, c0, t0, t)
      const a = qtan(b0, c0, t0, t)
      const L = 26 * (1 - 0.75 * u) + 4
      for (const sd of [-1, 1])
        s += P(
          petalD(L, L * 0.26, 'point'),
          mix(G.fern, G.sage, rng.range(0, 0.4)),
          G.stem,
          0.4,
          'leaf',
          `translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(cu(a + 90 + sd * 58))})`,
        )
    }
    return (
      s +
      P(
        petalD(8, 2.5, 'point'),
        G.fern,
        G.stem,
        0.4,
        'leaf',
        `translate(${f2(t0.x)} ${f2(t0.y)}) rotate(${f2(cu(qtan(b0, c0, t0, 1) + 90))})`,
      )
    )
  }
  if (kind === 'eucalyptus') {
    const n = rng.int(7, 10)
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const t = 0.3 + 0.7 * u
      const p = qpt(b0, c0, t0, t)
      const a = qtan(b0, c0, t0, t)
      const pr = (a + 90) * D2R
      const sd = i % 2 ? 1 : -1
      const r = 10 * (1 - 0.45 * u)
      const x = p.x + Math.cos(pr) * sd * r * 0.9
      const y = p.y + Math.sin(pr) * sd * r * 0.9
      const fill = mix(G.sage, '#DCE3F2', rng.range(0, 0.3))
      s += `<ellipse class="leaf" cx="${f2(x)}" cy="${f2(y)}" rx="${f2(r)}" ry="${f2(r * 0.86)}" fill="${fill}" stroke="${mix(G.stem, fill, 0.3)}" stroke-width=".45"/>`
    }
    return s
  }
  const n = rng.int(5, 7)
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const t = 0.35 + 0.63 * u
    const p = qpt(b0, c0, t0, t)
    const a = qtan(b0, c0, t0, t)
    const sd = i % 2 ? 1 : -1
    const L = 34 - 14 * u
    s += P(
      petalD(L, L * 0.17, 'point'),
      mix(G.sage, G.fern, rng.range(0, 0.5)),
      G.stem,
      0.45,
      'leaf',
      `translate(${f2(p.x)} ${f2(p.y)}) rotate(${f2(cu(a + 90 + sd * 34))})`,
    )
  }
  return s
}

function leafSprig(x: number, y: number, R: number, tilt: number, rng: Rng): string {
  return [-28, 0, 28]
    .map((offset) =>
      P(
        petalD(R * 1.5, R * 0.38, 'point'),
        mix(G.sage, G.fern, rng.range(0, 0.6)),
        G.stem,
        0.4,
        'leaf',
        `translate(${f2(x)} ${f2(y)}) rotate(${f2(clampUp(tilt + offset + rng.range(-8, 8)))})`,
      ),
    )
    .join('')
}

export { sepals, centreFor, HEADS, TOPDOWN, spike, filler, accentHead, wisp, greenery, leafSprig }
export type { HeadFn }
