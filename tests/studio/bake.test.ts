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

test('art library is within 80 KB gzipped', () => {
  expect(gzipSync(readFileSync('src/art/library.ts')).length).toBeLessThanOrEqual(80 * 1024)
})
