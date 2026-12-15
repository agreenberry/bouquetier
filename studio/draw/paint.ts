export type Tone = 'l' | 'b' | 'm' | 'd' | 'v'
export type Fixed =
  | 'leaf' | 'sage' | 'dark' | 'stem' | 'euc' | 'eucl' | 'olive'
  | 'olived' | 'wire' | 'vein' | 'ink' | 'cream' | 'shade' | 'dew'
  | 'gold' | 'amber'

/** One decimal place, as a string; never "-0". */
export const f = (n: number): string => String(Math.round(n * 10) / 10 + 0)

const tf = (tr?: string) => (tr ? ` transform="${tr}"` : '')

export const P = (d: string, fill: Tone | Fixed, op = 0.9, tr = ''): string =>
  `<path d="${d}" class="bq-${fill}" fill-opacity="${op}"${tf(tr)}/>`

/** A solid patch with a hairline of bare paper around it (class bq-gap). */
export const PG = (d: string, fill: Tone | Fixed, tr = '', op = 1): string =>
  `<path d="${d}" class="bq-${fill} bq-gap"${op < 1 ? ` fill-opacity="${op}"` : ''}${tf(tr)}/>`

export const G = (tr: string, inner: string, cls = ''): string =>
  `<g${tf(tr)}${cls ? ` class="${cls}"` : ''}>${inner}</g>`

export const line = (d: string, w: number, stroke: Tone | Fixed, op = 1): string =>
  `<path d="${d}" class="bq-s-${stroke}" fill="none" stroke-width="${w}" stroke-linecap="round"${op < 1 ? ` stroke-opacity="${op}"` : ''}/>`

export const dot = (x: number, y: number, r: number, fill: Tone | Fixed, op = 0.9): string =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="bq-${fill}" fill-opacity="${op}"/>`
