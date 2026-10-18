/* Distinct spins so bunched focal blooms are not identical stamps. */
import { hashStr, mulberry32 } from './rng'

const MIN_TURN = 10
const MAX_TURN = 25

type Spot = { x: number; y: number }

function randOf(seed: string, salt: string): () => number {
  return mulberry32(hashStr(`${seed}:focal-turn:${salt}`))
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function spread(count: number, sign: number): number[] {
  if (count <= 1) return [sign * round2((MIN_TURN + MAX_TURN) / 2)]
  const step = (MAX_TURN - MIN_TURN) / (count - 1)
  return Array.from({ length: count }, (_, i) => sign * round2(MIN_TURN + step * i))
}

function palette(n: number, rand: () => number): number[] {
  if (n === 2) {
    const a = 12 + rand() * 8
    let b = 12 + rand() * 8
    if (Math.abs(a - b) < 5) b = a > 18 ? a - 6 : a + 6
    const pair = rand() < 0.5 ? [-a, b] : [-b, a]
    return pair.map(round2)
  }
  const neg = Math.ceil(n / 2)
  const angles = [...spread(neg, -1), ...spread(n - neg, 1)]
  for (let i = angles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const swap = angles[i]
    angles[i] = angles[j]
    angles[j] = swap
  }
  return angles
}

function ringOrder(spots: readonly Spot[], rand: () => number): number[] {
  const n = spots.length
  const cx = spots.reduce((sum, spot) => sum + spot.x, 0) / n
  const cy = spots.reduce((sum, spot) => sum + spot.y, 0) / n
  const order = spots
    .map((spot, index) => ({ index, angle: Math.atan2(spot.y - cy, spot.x - cx) }))
    .sort((a, b) => a.angle - b.angle || a.index - b.index)
    .map((entry) => entry.index)
  const start = Math.floor(rand() * n)
  return order.map((_, index) => order[(start + index) % n])
}

function farthest(remaining: number[], taken: number[]): number {
  let pick = remaining[0]
  let best = -1
  for (const cand of remaining) {
    const gap = taken.length === 0 ? 999 : Math.min(...taken.map((angle) => Math.abs(cand - angle)))
    if (gap > best) {
      best = gap
      pick = cand
    }
  }
  return pick
}

function takeSpare(remaining: number[], taken: number[]): number {
  const angle = farthest(remaining, taken)
  remaining.splice(remaining.indexOf(angle), 1)
  taken.push(angle)
  return angle
}

function packedPlan<T extends Spot>(seed: string, blooms: readonly T[], extraCount: number) {
  const rand = randOf(seed, 'packed')
  const remaining = palette(blooms.length + extraCount, rand)
  const turns = new Map<T, number>()
  const taken: number[] = []
  if (blooms.length > 0) {
    for (const index of ringOrder(blooms, rand)) {
      const angle = farthest(remaining, taken)
      remaining.splice(remaining.indexOf(angle), 1)
      taken.push(angle)
      turns.set(blooms[index], angle)
    }
  }
  return {
    turns,
    spare: (spot: Spot) => {
      void spot
      return remaining.length > 0 ? takeSpare(remaining, taken) : taken[taken.length - 1] ?? 0
    },
  }
}

function cycle(rand: () => number): number[] {
  const mags = [11 + rand() * 2, 17 + rand() * 2, 23 + rand() * 2].sort((a, b) => a - b)
  const seq = [-mags[2], mags[2], -mags[1], mags[1], -mags[0], mags[0]].map(round2)
  if (rand() < 0.5) seq.reverse()
  const start = Math.floor(rand() * seq.length)
  return seq.map((_, index) => seq[(start + index) % seq.length])
}

type Neighbor = { angle: number; dist: number }

function pickSlot(slots: number[], neighbors: Neighbor[]): number {
  const blocked = neighbors
    .filter((neighbor) => neighbor.dist <= 100)
    .map((neighbor) => neighbor.angle)
  const candidates = [...slots]
  for (let mag = MIN_TURN; mag <= MAX_TURN; mag += 1) candidates.push(mag, -mag)
  let pick = candidates[0]
  let best = -1
  for (const cand of candidates) {
    const gap = blocked.length === 0 ? 999 : Math.min(...blocked.map((angle) => Math.abs(cand - angle)))
    if (gap > best) {
      best = gap
      pick = cand
    }
  }
  return round2(pick)
}

function nearAngles(spot: Spot, placed: { x: number; y: number; angle: number }[]): Neighbor[] {
  if (placed.length === 0) return []
  const ranked = placed
    .map((other) => ({ angle: other.angle, dist: Math.hypot(other.x - spot.x, other.y - spot.y) }))
    .sort((a, b) => a.dist - b.dist)
  const close = ranked.filter((other) => other.dist <= 140)
  return close.length > 0 ? close : ranked.slice(0, 1)
}

function ringPlan<T extends Spot>(seed: string, blooms: readonly T[]) {
  const rand = randOf(seed, 'ring')
  const slots = cycle(rand)
  const placed: { x: number; y: number; angle: number }[] = []
  const turns = new Map<T, number>()
  if (blooms.length > 0) {
    for (const index of ringOrder(blooms, rand)) {
      const bloom = blooms[index]
      const angle = pickSlot(slots, nearAngles(bloom, placed))
      turns.set(bloom, angle)
      placed.push({ x: bloom.x, y: bloom.y, angle })
    }
  }
  return {
    turns,
    spare: (spot: Spot) => {
      const angle = pickSlot(slots, nearAngles(spot, placed))
      placed.push({ x: spot.x, y: spot.y, angle })
      return angle
    },
  }
}

/** Face-on blooms spin in place. Profiles keep the stem angle and cock by `turn`. */
export function bunchRotation(stem: number, turn: number, faceOn: boolean): number {
  if (!turn) return stem
  return faceOn ? turn : stem + turn
}

/**
 * Signed degrees for focals already placed, plus a spare drawer for blooms added
 * later in the same bunch. A lone bloom with no spares stays at 0.
 */
export function planFocalTurns<T extends Spot>(
  seed: string,
  blooms: readonly T[],
  extraCount = 0,
): { turns: Map<T, number>; spare: (spot: Spot) => number } {
  const total = blooms.length + extraCount
  if (total < 2) return { turns: new Map(blooms.map((bloom) => [bloom, 0])), spare: () => 0 }
  if (total <= 8) return packedPlan(seed, blooms, extraCount)
  return ringPlan(seed, blooms)
}

export function focalBunchTurns<T extends Spot>(seed: string, blooms: readonly T[]): Map<T, number> {
  return planFocalTurns(seed, blooms, 0).turns
}
