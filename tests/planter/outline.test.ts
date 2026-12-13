import { outlineFor } from '../../src/planter/outline'

const r = outlineFor('rect', { width: 800, height: 500 })
test('rect length and corners', () => {
  expect(r.length).toBeCloseTo(2600)
  expect(r.corners.map(c => c.name)).toEqual(['tl','tr','br','bl'])
  expect(r.corners[2].normals.sort()).toEqual([0, 90])
})
test('walking the top edge points up and along +x', () => expect(r.at(100)).toMatchObject({ x: 100, y: 0, normal: -90, along: 0 }))
test('outside distance', () => { expect(r.outside(400, 250)).toBe(0); expect(r.outside(-30, -40)).toBeCloseTo(50) })
test('oval outline is ~ its perimeter', () => expect(outlineFor('oval', { width: 200, height: 100 }).length).toBeGreaterThan(480))
test('custom path with an arc falls back to rect', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(outlineFor('M0 0 A10 10 0 0 1 20 0Z', { width: 100, height: 50 }).length).toBeCloseTo(300)
  expect(warn).toHaveBeenCalledOnce()
  warn.mockRestore()
})

test('at wraps negative and past-length s', () => {
  const a = r.at(100)
  expect(r.at(100 + r.length)).toMatchObject({ x: a.x, y: a.y })
  expect(r.at(-r.length + 100)).toMatchObject({ x: a.x, y: a.y })
  expect(r.at(-100)).toMatchObject({ x: 0, y: 100, normal: 180, along: -90 })
})
test('rect edges walk clockwise', () => {
  expect(r.at(800 + 50)).toMatchObject({ x: 800, y: 50, normal: 0, along: 90 })
  expect(r.at(1300 + 50)).toMatchObject({ x: 750, y: 500, normal: 90, along: 180 })
})
test('rect corner normals and s', () => {
  expect(r.corners.map(c => c.normals)).toEqual([[-90, 180], [-90, 0], [0, 90], [90, 180]])
  expect(r.corners.map(c => c.s)).toEqual([0, 800, 1300, 2100])
})
test('project onto each rect edge', () => {
  expect(r.project(300, -20)).toMatchObject({ x: 300, y: 0, s: 300 })
  expect(r.project(900, 100)).toMatchObject({ x: 800, y: 100, s: 900 })
  expect(r.project(200, 600)).toMatchObject({ x: 200, y: 500, s: 1300 + 600 })
  expect(r.project(-10, 400)).toMatchObject({ x: 0, y: 400, s: 2100 + 100 })
})
test('rect paths', () => {
  expect(r.d).toBe('M0 0H800V500H0Z')
  expect(r.insetD(20)).toBe('M20 20H780V480H20Z')
})
test('arch corners and length', () => {
  const a = outlineFor('arch', { width: 200, height: 300 })
  expect(a.length).toBeCloseTo(Math.PI * 100 + 200 + 2 * 200, 0)
  expect(a.corners.map(c => c.name).sort()).toEqual(['bl', 'br', 'tl', 'tr'])
  const tl = a.corners.find(c => c.name === 'tl')!
  expect(tl.x).toBeCloseTo(0); expect(tl.y).toBeCloseTo(100)
  expect(a.corners.find(c => c.name === 'br')).toMatchObject({ x: 200, y: 300 })
  expect(a.outside(100, 150)).toBe(0)
  expect(a.outside(10, 10)).toBeGreaterThan(20)
})
test('oval corners', () => {
  const o = outlineFor('oval', { width: 200, height: 100 })
  expect(o.corners.map(c => c.name)).toEqual(['tl', 'tr', 'br', 'bl'])
  expect(o.corners.every(c => c.normals.length === 1)).toBe(true)
  expect(o.outside(100, 50)).toBe(0)
  expect(o.outside(100, -10)).toBeCloseTo(10, 0)
})
test('custom triangle normals point outward', () => {
  const t = outlineFor('M50 0L100 100L0 100Z', { width: 100, height: 100 })
  expect(t.length).toBeCloseTo(100 + 2 * Math.hypot(50, 100), 0)
  for (let s = 3; s < t.length; s += 37) {
    const p = t.at(s)
    const rad = p.normal * Math.PI / 180
    const out = t.outside(p.x + Math.cos(rad) * 3, p.y + Math.sin(rad) * 3)
    const inn = t.outside(p.x - Math.cos(rad) * 3, p.y - Math.sin(rad) * 3)
    expect(out).toBeGreaterThan(0)
    expect(inn).toBe(0)
  }
  expect(t.corners).toHaveLength(4)
  expect(t.insetD(10)).toMatch(/^M/)
})
test('counter-clockwise path is normalised to clockwise', () => {
  const t = outlineFor('M0 0L0 100L100 100L100 0Z', { width: 100, height: 100 })
  expect(t.at(10)).toMatchObject({ y: 0, normal: -90 })
})
test('unparsable path warns once and falls back', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(outlineFor('blob', { width: 10, height: 10 }).length).toBeCloseTo(40)
  expect(warn).toHaveBeenCalledOnce()
  warn.mockRestore()
})
