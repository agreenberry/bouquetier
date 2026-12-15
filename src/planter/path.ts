import type { Corner, Size } from '../types.js'
import { build, f, STEP, type CornerSpec, type Outline, type Pt } from './outline.js'

// The custom-shape parser: kept out of the main script and loaded with the art, since few pages use it.
class Unsupported extends Error {}

function parsePath(src: string): Pt[] {
  const toks = src.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g)
  if (!toks || !/^[mM]$/.test(toks[0])) throw new Unsupported('path must start with M')
  const pts: Pt[] = []
  let i = 0, cx = 0, cy = 0, sx = 0, sy = 0
  let prevC: Pt | null = null, prevQ: Pt | null = null
  let cmd = ''
  const num = () => { const v = parseFloat(toks[i++]); if (Number.isNaN(v)) throw new Unsupported('bad number'); return v }
  const cubic = (p1: Pt, p2: Pt, p3: Pt) => {
    const p0: Pt = [cx, cy]
    for (let k = 1; k <= 32; k++) {
      const t = k / 32, u = 1 - t
      pts.push([0, 1].map(j => u * u * u * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * p3[j]) as Pt)
    }
    cx = p3[0]; cy = p3[1]; prevC = p2; prevQ = null
  }
  const quad = (p1: Pt, p2: Pt) => {
    const p0: Pt = [cx, cy]
    for (let k = 1; k <= 32; k++) {
      const t = k / 32, u = 1 - t
      pts.push([0, 1].map(j => u * u * p0[j] + 2 * u * t * p1[j] + t * t * p2[j]) as Pt)
    }
    cx = p2[0]; cy = p2[1]; prevQ = p1; prevC = null
  }
  while (i < toks.length) {
    if (/^[a-zA-Z]$/.test(toks[i])) cmd = toks[i++]
    else if (!cmd) throw new Unsupported('number before command')
    else if (cmd === 'M') cmd = 'L'
    else if (cmd === 'm') cmd = 'l'
    else if (/^[zZ]$/.test(cmd)) throw new Unsupported('number after Z')
    const rel = cmd === cmd.toLowerCase()
    const ox = rel ? cx : 0, oy = rel ? cy : 0
    switch (cmd.toUpperCase()) {
      case 'M': cx = ox + num(); cy = oy + num(); sx = cx; sy = cy; pts.push([cx, cy]); prevC = prevQ = null; break
      case 'L': cx = ox + num(); cy = oy + num(); pts.push([cx, cy]); prevC = prevQ = null; break
      case 'H': cx = ox + num(); pts.push([cx, cy]); prevC = prevQ = null; break
      case 'V': cy = oy + num(); pts.push([cx, cy]); prevC = prevQ = null; break
      case 'C': { const a: Pt = [ox + num(), oy + num()], b: Pt = [ox + num(), oy + num()], c: Pt = [ox + num(), oy + num()]; cubic(a, b, c); break }
      case 'S': {
        const a: Pt = prevC ? [2 * cx - (prevC as Pt)[0], 2 * cy - (prevC as Pt)[1]] : [cx, cy]
        const b: Pt = [ox + num(), oy + num()], c: Pt = [ox + num(), oy + num()]; cubic(a, b, c); break
      }
      case 'Q': { const a: Pt = [ox + num(), oy + num()], b: Pt = [ox + num(), oy + num()]; quad(a, b); break }
      case 'T': {
        const a: Pt = prevQ ? [2 * cx - (prevQ as Pt)[0], 2 * cy - (prevQ as Pt)[1]] : [cx, cy]
        quad(a, [ox + num(), oy + num()]); break
      }
      case 'Z': cx = sx; cy = sy; prevC = prevQ = null; i = toks.length; break // only the first subpath is walked
      default: throw new Unsupported(`unsupported command ${cmd}`)
    }
  }
  return pts
}

export function custom(src: string, { width: w, height: h }: Size): Outline {
  let raw = parsePath(src)
  const area = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
  const x0 = Math.min(...raw.map(p => p[0])), x1 = Math.max(...raw.map(p => p[0]))
  const y0 = Math.min(...raw.map(p => p[1])), y1 = Math.max(...raw.map(p => p[1]))
  const kx = x1 > x0 ? w / (x1 - x0) : 1, ky = y1 > y0 ? h / (y1 - y0) : 1
  raw = raw.map(p => [(p[0] - x0) * kx, (p[1] - y0) * ky] as Pt)
  // drop consecutive duplicates and a repeated closing point
  raw = raw.filter((p, i) => { const q = raw[(i + raw.length - 1) % raw.length]; return i === 0 ? true : p[0] !== q[0] || p[1] !== q[1] })
  while (raw.length > 1 && raw[0][0] === raw[raw.length - 1][0] && raw[0][1] === raw[raw.length - 1][1]) raw.pop()
  if (raw.length < 3 || Math.abs(area(raw)) < 1e-6) throw new Unsupported('degenerate path')
  if (area(raw) < 0) raw.reverse()
  // start at the vertex nearest the top-left corner
  let st = 0
  raw.forEach((p, i) => { if (p[0] * p[0] + p[1] * p[1] < raw[st][0] ** 2 + raw[st][1] ** 2) st = i })
  raw = raw.slice(st).concat(raw.slice(0, st))
  // subdivide to ~2px, remembering where each original vertex lands
  const pts: Pt[] = [], idx: number[] = []
  raw.forEach((a, i) => {
    const b = raw[(i + 1) % raw.length]
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP))
    idx.push(pts.length)
    for (let j = 0; j < k; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k])
  })
  const boxCorners: [Corner, number, number][] = [['tl', 0, 0], ['tr', w, 0], ['br', w, h], ['bl', 0, h]]
  const specs: CornerSpec[] = boxCorners.map(([name, cx, cy]) => {
    let best = 0
    raw.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(raw[best][0] - cx, raw[best][1] - cy)) best = i })
    return { i: idx[best], name }
  })
  const poly = (p: Pt[]) => `M${p.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}Z`
  return build(pts, specs, poly(pts), px => {
    const sx = w > 0 ? Math.max(0, (w - 2 * px) / w) : 1, sy = h > 0 ? Math.max(0, (h - 2 * px) / h) : 1
    return poly(pts.map(p => [w / 2 + (p[0] - w / 2) * sx, h / 2 + (p[1] - h / 2) * sy] as Pt))
  })
}
