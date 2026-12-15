import { GREEN_SETS } from '../src/greens'
import { greenVars, isColor } from '../src/planter/greenmix'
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
  // an open comment would swallow the rest of the root's style; a backslash would escape the closing paren
  expect(isColor('rgb(1 2 3 / .5)')).toBe(true)
  for (const bad of ['rgb(/*)', 'rgb(1 2 3 /* x)', 'rgb(1 2 3\\)']) expect(isColor(bad)).toBe(false)
})
test('isColor rejects the CSS-wide keywords, which CSS.supports accepts (they would paint the greens black)', () => {
  const kws = ['inherit', 'initial', 'unset', 'revert', 'revert-layer', 'INHERIT', 'Unset']
  for (const k of kws) expect(isColor(k)).toBe(false)
  const g = globalThis as { CSS?: unknown }, had = g.CSS
  g.CSS = { supports: () => true }
  try {
    for (const k of kws) expect(isColor(k)).toBe(false)
    expect(isColor('seagreen')).toBe(true)
  } finally { g.CSS = had }
})
