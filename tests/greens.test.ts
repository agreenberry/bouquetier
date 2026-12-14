import { GREEN_SETS, greenVars, isColor } from '../src/greens'
test('the named sets are the spec table', () => {
  expect(GREEN_SETS.garden.leaf).toBe('#5f7f3f'); expect(GREEN_SETS.sage.leaf).toBe('#8a9a6c')
  expect(GREEN_SETS.forest.dark).toBe('#2a4f37'); expect(GREEN_SETS.olive.vein).toBe('#6c7a2c')
  for (const s of Object.values(GREEN_SETS)) expect(Object.keys(s).sort()).toEqual(['dark','euc','eucl','leaf','olive','olived','sage','stem','vein','wire'])
})
test('a custom green derives every token from it', () => {
  const v = greenVars('#4f7a3a')
  expect(v.leaf).toBe('#4f7a3a')
  for (const k of ['sage','dark','stem','euc','eucl','olive','olived','wire','vein'] as const) expect(v[k]).toMatch(/^color-mix\(in oklab,#4f7a3a,/)
})
test('isColor without CSS', () => {
  for (const ok of ['#4f7a3a', '#abc', 'seagreen', 'rgb(1 2 3)', 'oklch(.5 .1 140)']) expect(isColor(ok)).toBe(true)
  for (const bad of ['', '#zz', 'red;x:y', 'url(x)', 'rgb(1,2,3);}', '"red"']) expect(isColor(bad)).toBe(false)
})
