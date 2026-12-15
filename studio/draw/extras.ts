import type { Rng } from '../../src/rng'
import type { Drawn } from './flowers'
import { f, line, P, type Fixed } from './paint'
import { at, blob, leaf, petal } from './shapes'

/** A low bed of leaves that a stem grows out of; fans ±45° from straight up. */
export function bed(rng: Rng, size: number): Drawn {
  let s = ''
  const n = 3 + (rng.chance(0.4) ? 1 : 0)
  const tones: Fixed[] = ['leaf', 'sage', 'olive', 'euc']
  for (let i = 0; i < n; i++) {
    s += at([rng.range(-3, 3), rng.range(-2, 2)], -90 + rng.range(-45, 45), leaf(rng, rng.range(11, 19) * size, rng.pick(tones), 0.3))
  }
  return { svg: s }
}

/** Three small soft blobs of paint, in the palette colour. */
export function fleck(rng: Rng): Drawn {
  let s = ''
  for (let i = 0; i < 3; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0, 4)
    s += P(blob(rng, rng.range(1.2, 3.5), rng.range(0.8, 2.4), 0.3, 6), i % 2 ? 'v' : 'l', 0.7, `translate(${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}) rotate(${f(rng.range(0, 180))})`)
  }
  return { svg: s }
}

/** One leaf along a bloom's stem, pointing up from (0,0): a clean pointed blade with a midrib. */
export function stemLeaf(rng: Rng): Drawn {
  const L = rng.range(24, 34), bend = rng.range(-0.18, 0.18)
  const blade = petal(rng, L, L * 0.21, { belly: 1, tip: 'point', bend, wobble: 0.02 })
  const rib = `M0 -1Q${f(bend * L * 0.2)} ${f(-L * 0.5)} ${f(bend * L * 0.8)} ${f(-L * 0.9)}`
  return { svg: P(blade, rng.chance(0.5) ? 'leaf' : 'sage', 0.9) + line(rib, 0.5, 'vein', 0.7) }
}
