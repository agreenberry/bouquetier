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
