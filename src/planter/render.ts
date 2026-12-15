import type { ArtMeta, Piece } from '../types'
import type { Garden } from './plant'
import { stemCurve, stemPath } from './stem'

/** `shift`: seconds of growth already played, so a redraw mid-growth carries on instead of starting over. */
export type RenderOpts = { id: string; animate: boolean; shift?: number }

const f1 = (n: number) => String(+n.toFixed(1))
const f3 = (n: number) => String(+n.toFixed(3))
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const HUGE = 'M-1e5 -1e5H1e5V1e5H-1e5Z'

const finite = (...n: number[]) => n.every(Number.isFinite)

/** Style attribute carrying the per-element custom properties that inherit into the symbol. */
function style(p: Piece, d: string | false): string {
  const v: string[] = []
  if (p.color) v.push(`--bq-c:${esc(p.color.replace(/[;{}]/g, ''))}`)
  if (d) v.push(d)
  return v.length ? ` style="${v.join(';')}"` : ''
}

export function renderGarden(g: Garden, meta: ArtMeta[], r: RenderOpts): { defs: string; body: string } {
  const id = r.id.replace(/[^A-Za-z0-9_-]/g, '-')
  const { width, height } = g.size
  const inset = Math.max(0, Math.min(g.options.overlap, 0.45 * Math.min(width, height)))
  // stems show only outside the box, so every stem comes out of its edge and no stem's end is ever seen
  const defs = `<clipPath id="${id}-clip"><path clip-rule="evenodd" d="${HUGE} ${g.outline.insetD(inset)}"/></clipPath>` +
    `<clipPath id="${id}-out"><path clip-rule="evenodd" d="${HUGE} ${g.outline.d}"/></clipPath>`

  const byId = new Map(meta.map((m) => [m.id, m]))
  const sorted = g.pieces.map((p, i) => ({ p, i })).sort((a, b) => a.p.z - b.p.z || a.i - b.i).map((e) => e.p)

  const delay = (p: Piece) => r.animate && `--d:${f1(p.delay - (r.shift ?? 0))}s`
  let back = '', stems = '', beds = '', front = ''
  for (const p of sorted) {
    const m = byId.get(p.art)
    if (!m || !finite(p.x, p.y, p.dir, p.len, p.rot, p.scale, p.delay, p.bend ?? 0)) continue
    const tuck = p.group === 'tuck'
    const bloomHead = p.role === 'bloom' && !tuck
    const stemmed = p.len > 0 && !tuck && (p.role === 'bloom' || (p.role === 'filler' && m.head === true))
    let x = p.x, y = p.y
    if (stemmed) {
      ;[x, y] = stemCurve(p).end
      stems += `<path class="bq-line bq-s-stem" pathLength="1" d="${stemPath(p)}" stroke-width=".9" fill="none"${r.animate ? ` style="${delay(p)}"` : ''}/>`
    }
    if (!finite(x, y)) continue
    const s = bloomHead ? p.scale * 1.08 : p.scale
    let t = `translate(${f1(x)} ${f1(y)}) rotate(${f1(p.rot)}) scale(${p.mirror ? '-' : ''}${f3(s)} ${f3(s)})`
    if (tuck) t += ` translate(${f1(-m.center[0])} ${f1(-m.center[1])})`
    const use = `<use href="#${esc(p.art)}" transform="${t}"${style(p, delay(p))}/>`
    if (p.role === 'bed') beds += use
    else if (p.role === 'greenery' && p.z < 1) back += use
    else front += use
  }
  const gv = g.options.greens
  const gs = gv ? ` style="${Object.entries(gv).map(([k, v]) => `--bq-g-${k}:${esc(v)}`).join(';')}"` : ''
  const cls = r.animate ? ' class="bq-grow"' : ''
  return { defs, body: `<g clip-path="url(#${id}-clip)"${gs}${cls}>${back}<g clip-path="url(#${id}-out)">${stems}</g>${beds}${front}</g>` }
}
