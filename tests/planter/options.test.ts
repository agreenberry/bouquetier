import { afterEach, vi } from 'vitest'
import { resolveOptions, PALETTES } from '../../src/planter/options'
import { META } from '../fixtures/meta'
import { GREEN_SETS } from '../../src/greens'
import { TONE_CSS } from '../../src/style'

afterEach(() => vi.restoreAllMocks())

test('defaults', () =>
  expect(resolveOptions({}, META)).toMatchObject({
    layout: 'frame', shape: 'rect', density: 0.5, wildness: 0.4, overlap: 20, reach: 110, size: 1, grow: 'visible',
    corners: ['tl', 'br'], edge: 'bottom', symmetric: false,
  }))
test('default mix weights spikes at half', () => {
  const m = resolveOptions({}, META).mix
  expect(m.blooms.find((b) => b.kind === 'hyacinth')!.weight).toBe(0.5)
  expect(m.blooms.find((b) => b.kind === 'snapdragon')!.weight).toBe(0.5)
  expect(m.blooms.find((b) => b.kind === 'rose')!.weight).toBe(1)
  expect(m.greens.length).toBe(6)
  expect(m.fillers.length).toBe(4)
})
test('missing seed is fresh, given seed kept', () => {
  expect(resolveOptions({}, META).seed).toMatch(/-\d{3}$/)
  expect(resolveOptions({ seed: 'x' }, META).seed).toBe('x')
})
test('only blooms listed → greenery and filler added', () => {
  const m = resolveOptions({ flowers: ['rose', { kind: 'tulip', color: '#d98a7a' }] }, META).mix
  expect(m.blooms.map((b) => b.kind)).toEqual(['rose', 'tulip'])
  expect(m.blooms[1].color).toBe('#d98a7a')
  expect(m.blooms[0].color).toBeUndefined()
  expect(m.blooms[0].weight).toBe(1)
  expect(m.greens.length).toBeGreaterThan(0)
  expect(m.fillers.length).toBeGreaterThan(0)
})
test('list with greenery is complete', () =>
  expect(resolveOptions({ flowers: ['rose', 'fern'] }, META).mix).toMatchObject({ fillers: [], greens: ['fern'] }))
test('filler colour kept', () =>
  expect(resolveOptions({ flowers: ['rose', { kind: 'larkspur', color: '#123456' }] }, META).mix.fillers).toEqual([
    { kind: 'larkspur', color: '#123456' },
  ]))
test('unknown and unbaked kinds are skipped with one warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const m = resolveOptions({ flowers: ['rose', 'orchid' as never] }, META.filter((x) => x.kind !== 'rose')).mix
  expect(m.blooms.length).toBeGreaterThan(0)
  expect(warn).toHaveBeenCalledTimes(1)
  expect(String(warn.mock.calls[0][0])).toMatch(/rose/)
  expect(String(warn.mock.calls[0][0])).toMatch(/orchid/)
})
test('no warning when all kinds are fine', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  resolveOptions({ flowers: ['rose'] }, META)
  expect(warn).not.toHaveBeenCalled()
})
test('clamps', () => {
  expect(resolveOptions({ density: 3, overlap: -5 }, META)).toMatchObject({ density: 1, overlap: 0 })
  expect(resolveOptions({ density: -1, wildness: 9, reach: -2 }, META)).toMatchObject({ density: 0, wildness: 1, reach: 0 })
})
test('size clamps to 0.25–4', () => {
  expect(resolveOptions({ size: 0.01 }, META).size).toBe(0.25)
  expect(resolveOptions({ size: 10 }, META).size).toBe(4)
})
test('palette by name, array, and unknown', () => {
  expect(resolveOptions({ palette: 'dusk' }, META).palette).toEqual(PALETTES.dusk)
  expect(resolveOptions({ palette: ['#111', '#222'] }, META).palette).toEqual(['#111', '#222'])
  expect(Object.keys(PALETTES)).toEqual(['meadow', 'blush', 'dusk', 'sorbet'])
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(resolveOptions({ palette: 'nope' }, META).palette).toEqual(PALETTES.meadow)
  expect(warn).toHaveBeenCalledTimes(1)
})

test('an empty or invalid palette falls back to meadow with one warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(resolveOptions({ palette: [] }, META).palette).toEqual(PALETTES.meadow)
  expect(warn).toHaveBeenCalledTimes(1)
  expect(resolveOptions({ palette: [3, null, ''] as unknown as string[] }, META).palette).toEqual(PALETTES.meadow)
  expect(resolveOptions({ palette: ['#123456', 7] as unknown as string[] }, META).palette).toEqual(['#123456'])
  expect(warn).toHaveBeenCalledTimes(3)
  warn.mockRestore()
})

test('an unsupported shape path resolves to rect, with one warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(resolveOptions({ shape: 'M0 0 Q 1 1' }, META).shape).toBe('rect')
  expect(warn).toHaveBeenCalledTimes(1)
  expect(resolveOptions({ shape: 'M0 0 L10 0 L10 10 Z' }, META).shape).toBe('M0 0 L10 0 L10 10 Z')
  expect(resolveOptions({ shape: 'oval' }, META).shape).toBe('oval')
  expect(warn).toHaveBeenCalledTimes(1)
  warn.mockRestore()
})

test('warnings go to the given warn function', () => {
  const said: string[] = []
  resolveOptions({ palette: 'nope', shape: 'Mx' }, META, (m) => said.push(m))
  expect(said).toHaveLength(2)
})

test('a missing colour degrades to a meadow pink, not black', () => {
  expect(TONE_CSS).not.toMatch(/var\(--bq-c\)/)
  expect(TONE_CSS).toContain('var(--bq-c,#e2a0a8)')
  expect(PALETTES.meadow).toContain('#e2a0a8')
})

test('there is no sun option', () => {
  const r = resolveOptions({ sun: 'right' } as never, META)
  expect('sun' in r).toBe(false)
})

test('greens: garden by default, named sets, custom, and fallback', () => {
  expect(resolveOptions({}, META).greens).toBeNull()
  expect(resolveOptions({ greens: 'garden' }, META).greens).toBeNull()
  expect(resolveOptions({ greens: 'forest' }, META).greens).toEqual(GREEN_SETS.forest)
  expect(resolveOptions({ greens: 'olive' }, META).greens).toEqual(GREEN_SETS.olive) // the set, not CSS olive
  expect(resolveOptions({ greens: '#4f7a3a' }, META).greens!.leaf).toBe('#4f7a3a')
  const warn = vi.fn()
  expect(resolveOptions({ greens: 'red;x:y' }, META, warn).greens).toBeNull()
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('greens'))
})
test('greens: a set name is trimmed like a colour is', () => {
  const warn = vi.fn()
  expect(resolveOptions({ greens: ' forest' }, META, warn).greens).toEqual(GREEN_SETS.forest)
  expect(resolveOptions({ greens: 'garden ' }, META, warn).greens).toBeNull()
  expect(resolveOptions({ greens: ' #4f7a3a ' }, META, warn).greens!.leaf).toBe('#4f7a3a')
  expect(warn).not.toHaveBeenCalled()
})
test('greenery defaults to 0.5 and clamps to 0–1', () => {
  expect(resolveOptions({}, META).greenery).toBe(0.5)
  expect(resolveOptions({ greenery: -1 }, META).greenery).toBe(0)
  expect(resolveOptions({ greenery: 2 }, META).greenery).toBe(1)
  expect(resolveOptions({ greenery: 0.3 }, META).greenery).toBe(0.3)
})
