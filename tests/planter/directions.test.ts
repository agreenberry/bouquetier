import { clampOut, curlsRight, faceSun, habit, outBy, sunAngleAt, turnTo, MIN_OUT } from '../../src/planter/directions'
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
test('MIN_OUT', () => expect(MIN_OUT).toEqual({ greenery: 15, filler: 10, bloom: 0 }))
test('clampOut never leaves a direction pointing into the box', () => {
  for (let d = -180; d < 180; d += 3) for (const normals of [[-90], [0], [90], [180], [-90, 0], [0, 90]])
    expect(outBy(clampOut(d, normals, 15), normals)).toBeGreaterThanOrEqual(15 - 1e-9)
})
test('clampOut leaves allowed directions alone', () => expect(clampOut(-80, [-90], 15)).toBe(-80))
test('no sun, no turn', () => expect(faceSun(rngFrom('x'), 30, undefined)).toBe(30))
test('faceSun consumes no rng without a sun', () => {
  const rng = rngFrom('x'); faceSun(rng, 30, undefined)
  expect(rng.r()).toBe(rngFrom('x').r())
})
test('sun turns at most 40°', () => {
  const rng = rngFrom('s'); for (let i = 0; i < 200; i++) expect(Math.abs(faceSun(rng, 0, 180) - 0)).toBeLessThanOrEqual(40)
})
test('sunAngleAt', () => {
  const size = { width: 400, height: 200 }
  expect(sunAngleAt(undefined, 0, 0, size)).toBeUndefined()
  expect(sunAngleAt('top-right', 5, 5, size)).toBe(-45)
  expect(sunAngleAt('left', 5, 5, size)).toBe(180)
  expect(sunAngleAt({ x: 0.5, y: 2 }, 200, 100, size)).toBeCloseTo(90)
  expect(sunAngleAt({ x: 1.5, y: 0.5 }, 200, 100, size)).toBeCloseTo(0)
})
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
