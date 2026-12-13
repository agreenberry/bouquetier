import { afterEach, vi } from 'vitest'
import { resolveOptions, PALETTES } from '../../src/planter/options'
import { META } from '../fixtures/meta'

afterEach(() => vi.restoreAllMocks())

test('defaults', () =>
  expect(resolveOptions({}, META)).toMatchObject({
    layout: 'frame', shape: 'rect', density: 0.5, wildness: 0.4, overlap: 20, reach: 110, size: 1, grow: 'visible',
    corners: ['tl', 'br'], edge: 'bottom',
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
