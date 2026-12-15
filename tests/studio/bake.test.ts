import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

test('library matches keep.json, ids unique, attach at origin', async () => {
  const { library } = await import('../../src/art/library')
  const keep = JSON.parse(readFileSync('studio/keep.json', 'utf8')).keep
  expect(library.meta).toHaveLength(keep.length)
  expect(new Set(library.meta.map(m => m.id)).size).toBe(keep.length)
  expect(library.symbols.match(/<symbol /g)).toHaveLength(keep.length)
  expect(library.symbols).not.toMatch(/#[0-9a-f]{6}\b/i)
})

test('art library is within 100 KB gzipped', () => {
  expect(gzipSync(readFileSync('src/art/library.ts')).length).toBeLessThanOrEqual(100 * 1024)
})

test('attach point (0,0) lies within every stemmed piece box, give or take 3 units', async () => {
  const { library } = await import('../../src/art/library')
  const bad = library.meta
    .filter(m => ['bloom', 'greenery', 'filler', 'leaf'].includes(m.role))
    .filter(({ box: [x, y, w, h] }) => !(x - 3 <= 0 && 0 <= x + w + 3 && y - 3 <= 0 && 0 <= y + h + 3))
    .map(m => m.id)
  expect(bad).toEqual([])
})

// Every bloom is drawn at the size it shows at (the planter scales all kinds alike), so the kinds keep
// to a ladder: a peony is the biggest head, a rose next, then the open flowers, then tulip and sweet pea.
// [lo, hi] bound each kind's mean largest side; no single drawing passes `cap`. Spikes are tall by habit.
const LADDER: Record<string, [number, number]> = {
  peony: [52, 62], rose: [44, 54], cosmos: [40, 50], anemone: [36, 44], daisy: [38, 48],
  tulip: [34, 42], 'sweet pea': [32, 40],
}
const CAP = 68

test('bloom sizes keep to the ladder', async () => {
  const { library } = await import('../../src/art/library')
  const by = new Map<string, number[]>()
  for (const m of library.meta) if (m.role === 'bloom' && m.view !== 'one') {
    const big = Math.max(m.box[2], m.box[3])
    expect(big, m.id).toBeLessThanOrEqual(CAP)
    by.set(m.kind, [...(by.get(m.kind) ?? []), big])
  }
  for (const [kind, [lo, hi]] of Object.entries(LADDER)) {
    const v = by.get(kind)!, mean = v.reduce((a, b) => a + b) / v.length
    expect(mean, kind).toBeGreaterThanOrEqual(lo); expect(mean, kind).toBeLessThanOrEqual(hi)
  }
})
