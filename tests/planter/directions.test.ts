import { clampOut, curlsRight, habit, outBy, turnTo, MIN_OUT, STRAY } from '../../src/planter/directions'
import { rngFrom } from '../../src/rng'

test('turnTo is the signed shortest turn in (-180, 180]', () => {
  expect(turnTo(0, 90)).toBe(90)
  expect(turnTo(0, -90)).toBe(-90)
  expect(turnTo(170, -170)).toBe(20)
  expect(turnTo(-170, 170)).toBe(-20)
  expect(turnTo(0, 180)).toBe(180)
  for (let a = -400; a < 400; a += 17) for (let b = -400; b < 400; b += 13) {
    const t = turnTo(a, b)
    expect(t).toBeGreaterThan(-180)
    expect(t).toBeLessThanOrEqual(180)
  }
})
test('MIN_OUT', () => expect(MIN_OUT).toEqual({ greenery: 30, filler: 30, bloom: 30, leaf: 15 }))

// The rules for where a plant may point, written out here so the planter can't quietly drift from them:
// 1. out from the frame: within 90 - MIN_OUT degrees of the edge's outward normal (a cone, not just "not into the box");
// 2. no drooping: below horizontal no more than the edge itself faces down;
// 3. only an edge that faces down (sin(normal) > .7, under the box) may have plants hang from it.
const D = Math.PI / 180
const KINDS = { bloom: ['rose', 'sweet pea'], filler: ['larkspur', "baby's breath"], greenery: ['fern', 'tendril'] } as const
const AROUND = Array.from({ length: 24 }, (_, i) => -180 + i * 15) // edge normals all the way round
const facesDown = (n: number) => Math.sin(n * D) > .7
test('habit points out from the frame, for every role, kind and edge', () => {
  for (const role of ['bloom', 'filler', 'greenery'] as const) for (const kind of KINDS[role]) for (const n of AROUND) {
    const rng = rngFrom(`${kind}${n}`)
    for (let i = 0; i < 200; i++) {
      const d = habit(rng, role, kind, n, [n])
      expect(outBy(d, [n]), `${kind} on normal ${n} points ${d}`).toBeGreaterThanOrEqual(MIN_OUT[role] - 1e-9)
    }
  }
})
test("habit never droops on an edge that doesn't face down", () => {
  for (const role of ['bloom', 'filler', 'greenery'] as const) for (const kind of KINDS[role]) for (const n of AROUND.filter(n => !facesDown(n))) {
    const rng = rngFrom(`${kind}${n}`)
    for (let i = 0; i < 200; i++) {
      const d = habit(rng, role, kind, n, [n])
      expect(Math.sin(d * D), `${kind} on normal ${n} points ${d}`).toBeLessThanOrEqual(Math.max(0, Math.sin(n * D)) + 1e-9)
    }
  }
})
test('on a slope that faces down, hanging drapers lean away from the box', () => {
  for (const [n, side] of [[120, 1], [60, -1]] as const) {
    const rng = rngFrom(`slope${n}`)
    const hung = Array.from({ length: 400 }, () => habit(rng, 'greenery', 'tendril', n, [n])).filter(d => Math.abs(turnTo(90, d)) <= 45)
    expect(hung.length).toBeGreaterThan(100)
    for (const d of hung) expect(Math.sign(turnTo(90, d)), `normal ${n}, hangs at ${d}`).toBe(side)
  }
})
test('clampOut never leaves a direction pointing into the box', () => {
  for (let d = -180; d < 180; d += 3) for (const normals of [[-90], [0], [90], [180], [-90, 0], [0, 90]])
    expect(outBy(clampOut(d, normals, 15), normals)).toBeGreaterThanOrEqual(15 - 1e-9)
})
test('clampOut leaves allowed directions alone', () => expect(clampOut(-80, [-90], 15)).toBe(-80))
test('on a right-side edge, greenery climbs: mostly upward, leaning out', () => {
  const rng = rngFrom('g'); const dirs = Array.from({ length: 200 }, () => habit(rng, 'greenery', 'fern', 0, [0]))
  const up = dirs.filter(d => d < -20 && d > -90 - 1e-9).length
  expect(up / dirs.length).toBeGreaterThan(.6)
})
test('curlsRight', () => {
  expect(curlsRight(-90, [0])).toBe(true)
  expect(curlsRight(-90, [180])).toBe(false)
})
test('bottom-edge drapers mostly hang', () => {
  const rng = rngFrom('d'); const dirs = Array.from({ length: 200 }, () => habit(rng, 'greenery', 'tendril', 90, [90]))
  expect(dirs.filter(d => Math.abs(turnTo(90, d)) <= 45).length / dirs.length).toBeGreaterThan(.5)
})
test('bottom-edge drapers hang tilted, not plumb', () => {
  const rng = rngFrom('d'); const dirs = Array.from({ length: 400 }, () => habit(rng, 'greenery', 'tendril', 90, [90]))
  expect(dirs.some(d => Math.abs(d - 90) < 1e-6)).toBe(false)
  const hang = dirs.filter(d => Math.abs(turnTo(90, d)) <= 45)
  expect(hang.filter(d => Math.abs(turnTo(90, d)) >= 10 - 1e-9).length / hang.length).toBeGreaterThan(.8)
  expect(hang.some(d => turnTo(90, d) <= -10) && hang.some(d => turnTo(90, d) >= 10)).toBe(true)
})

test('blooms and fillers grow straight out from their edge, give or take STRAY', () => {
  for (const role of ['bloom', 'filler'] as const) for (const kind of KINDS[role]) for (const n of AROUND) {
    const rng = rngFrom(`straight${kind}${n}`)
    for (let i = 0; i < 100; i++) expect(Math.abs(turnTo(n, habit(rng, role, kind, n, [n]))), `${kind} on ${n}`).toBeLessThanOrEqual(STRAY[role] + 1e-9)
  }
})
test('at a corner, blooms fan only across the corner\'s own quarter', () => {
  const rng = rngFrom('corner')
  for (let i = 0; i < 200; i++) {
    const d = habit(rng, 'bloom', 'rose', rng.range(-180, 90), [-90, 0]) // a top-right corner, any growth normal
    expect(turnTo(-90, d)).toBeGreaterThanOrEqual(-STRAY.bloom - 1e-9); expect(turnTo(-90, d)).toBeLessThanOrEqual(90 + STRAY.bloom + 1e-9)
  }
})
