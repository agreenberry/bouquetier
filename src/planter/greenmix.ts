import type { GreenToken } from '../greens.js'

// custom green: each token is the colour mixed with `mixer` by `pct`%
const RECIPE: Record<Exclude<GreenToken, 'leaf'>, [string, number]> = {
  sage: ['white', 22], dark: ['black', 32], stem: ['#3a3a1c', 45], euc: ['#8fb5b8', 45], eucl: ['#cfe0dc', 60],
  olive: ['#a3a868', 35], olived: ['#5c6038', 40], wire: ['#4a4a30', 35], vein: ['black', 12],
}

export function greenVars(c: string): Record<GreenToken, string> {
  const v = { leaf: c } as Record<GreenToken, string>
  for (const k in RECIPE) {
    const [m, p] = RECIPE[k as keyof typeof RECIPE]
    v[k as GreenToken] = `color-mix(in oklab,${c},${m} ${p}%)`
  }
  return v
}

// without CSS.supports: a hex, a name or a colour function, with nothing inside that could close the root's
// style attribute or rule, open a comment (`*`) or escape the closing paren (`\`)
const COLOR = /^(#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|[a-z]+|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^;{}()"'<>*\\]*\))$/i
// CSS.supports accepts the CSS-wide keywords, but in color-mix() they make every green token black
const KEYWORD = /^(inherit|initial|unset|revert(-layer)?)$/i

export function isColor(s: string): boolean {
  if (KEYWORD.test(s)) return false
  const css = (globalThis as { CSS?: { supports?: (p: string, v: string) => boolean } }).CSS
  return css?.supports ? css.supports('color', s) : COLOR.test(s)
}
