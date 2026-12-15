export type GreenToken = 'leaf' | 'sage' | 'dark' | 'stem' | 'euc' | 'eucl' | 'olive' | 'olived' | 'wire' | 'vein'

const TOKENS: GreenToken[] = ['leaf', 'sage', 'dark', 'stem', 'euc', 'eucl', 'olive', 'olived', 'wire', 'vein']
const set = (s: string) => Object.fromEntries(s.split(' ').map((h, i) => [TOKENS[i], '#' + h])) as Record<GreenToken, string>

export const GREEN_SETS: Record<'garden' | 'sage' | 'forest' | 'olive', Record<GreenToken, string>> = {
  garden: set('5f7f3f 7f9a5e 3d5a2a 46572c 6c9384 98b8a6 74904c 536b36 506238 55703c'),
  sage: set('8a9a6c a3b08c 5f6e48 56603f 9cb0a2 bccabd 98a68a 77866b 6f7a5c 76835a'),
  forest: set('3f7650 6a9774 2a4f37 33503a 5f8f8a 8fb5ad 5d855a 3f6143 3f5c44 4a6e52'),
  olive: set('7a8a2e 9aa656 4f5a1c 4f5622 8a9c6a b1bd8c 8d963c 646b26 5d6428 6c7a2c'),
}
