export type GreenToken = 'leaf' | 'sage' | 'dark' | 'stem' | 'euc' | 'eucl' | 'olive' | 'olived' | 'wire' | 'vein'

const TOKENS: GreenToken[] = ['leaf', 'sage', 'dark', 'stem', 'euc', 'eucl', 'olive', 'olived', 'wire', 'vein']
const set = (s: string) => Object.fromEntries(s.split(' ').map((h, i) => [TOKENS[i], '#' + h])) as Record<GreenToken, string>

export const GREEN_SETS: Record<'garden' | 'sage' | 'forest' | 'olive', Record<GreenToken, string>> = {
  garden: set('5f7f3f 7f9a5e 3d5a2a 46572c 6c9384 98b8a6 74904c 536b36 506238 55703c'),
  sage: set('8a9a6c a3b08c 5f6e48 56603f 9cb0a2 bccabd 98a68a 77866b 6f7a5c 76835a'),
  forest: set('3f7650 6a9774 2a4f37 33503a 5f8f8a 8fb5ad 5d855a 3f6143 3f5c44 4a6e52'),
  olive: set('7a8a2e 9aa656 4f5a1c 4f5622 8a9c6a b1bd8c 8d963c 646b26 5d6428 6c7a2c'),
}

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
