import { rngFrom } from '../../src/rng'
import { FLOWER_DRAWERS } from '../../studio/draw/flowers'

const shapes = (s: string) => (s.match(/<(path|circle|ellipse)\b/g) ?? []).length
// Spikes are many small florets, so they may go up to 24 shapes.
// The tulip is painted in 4–5 washes in the approved sketch. Spec: "Fix how a flower looks by reshaping
// its outline, never by adding layers", so it is not padded up to 7.
const MAX: Record<string, number> = { hyacinth: 24, snapdragon: 24 }
// Whorled heads paint every petal of one tone and depth as one path (paper hairlines still part
// them), so a 21-ray daisy seen from above is only a handful of shapes.
const MIN: Record<string, number> = { tulip: 4, cosmos: 4, anemone: 4, daisy: 4 }

for (const [kind, d] of Object.entries(FLOWER_DRAWERS)) for (const view of d.views) {
  const lo = MIN[kind] ?? 7, hi = MAX[kind] ?? 16
  test(`${kind} ${view}: classes only, ${lo}–${hi} shapes, deterministic`, () => {
    const a = d.draw(rngFrom(`${kind}-${view}-1`), view).svg
    expect(a).not.toMatch(/#[0-9a-f]{3,6}\b/i)
    expect(a).not.toMatch(/stroke="(?!none)/)          // no outlines on petals
    expect(shapes(a)).toBeGreaterThanOrEqual(lo); expect(shapes(a)).toBeLessThanOrEqual(hi)
    expect(a).toBe(d.draw(rngFrom(`${kind}-${view}-1`), view).svg)
  })
}
test('tulip is never drawn from above', () => expect(FLOWER_DRAWERS.tulip.views).not.toContain('top'))
test('views per kind', () => {
  const views = Object.fromEntries(Object.entries(FLOWER_DRAWERS).map(([k, d]) => [k, d.views]))
  expect(views).toEqual({
    tulip: ['side', 'three'], rose: ['side', 'three', 'top'], peony: ['side', 'three', 'top'],
    cosmos: ['side', 'three', 'top'], anemone: ['side', 'three', 'top'], daisy: ['side', 'three', 'top'],
    'sweet pea': ['side', 'three', 'top'], hyacinth: ['one'], snapdragon: ['one'],
  })
})
