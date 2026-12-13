/** Bake-time path squeeze: whole-number coordinates, relative commands, minimal separators. */
const NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi
const ARGS: Record<string, number> = { m: 2, l: 2, c: 6, q: 4, a: 7, z: 0 }

function emit(nums: number[]): string {
  let s = ''
  for (const n of nums) {
    const t = String(n + 0)
    s += s === '' || t.startsWith('-') ? t : ' ' + t
  }
  return s
}

export function compactPath(d: string): string {
  let x = 0, y = 0, sx = 0, sy = 0
  let out = ''
  let last = ''
  for (const [, cmd, rest] of d.matchAll(/([MLCQAZmlcqaz])([^MLCQAZmlcqaz]*)/g)) {
    const lower = cmd.toLowerCase()
    const rel = cmd === lower
    const nums = (rest.match(NUM) ?? []).map(Number)
    const n = ARGS[lower]
    if (lower === 'z') { out += 'z'; last = 'z'; x = sx; y = sy; continue }
    for (let i = 0; i < nums.length; i += n) {
      const a = nums.slice(i, i + n)
      const ox = rel ? x : 0, oy = rel ? y : 0
      let res: number[]
      if (lower === 'a') {
        const ex = Math.round(a[5] + ox), ey = Math.round(a[6] + oy)
        res = [Math.round(a[0]), Math.round(a[1]), Math.round(a[2]), a[3], a[4], ex - x, ey - y]
        x = ex; y = ey
      } else {
        res = []
        for (let k = 0; k < n; k += 2) {
          const px = Math.round(a[k] + ox), py = Math.round(a[k + 1] + oy)
          res.push(px - x, py - y)
          if (k === n - 2) { x = px; y = py }
        }
      }
      // After the first pair, M continues as an implicit lineto: write it as one.
      const letter = lower === 'm' && i > 0 ? 'l' : lower
      if (lower === 'm' && i === 0) { sx = x; sy = y }
      out += (letter === last ? (res[0] < 0 ? '' : ' ') : letter) + emit(res)
      last = letter
    }
  }
  return out
}

/** Squeeze every path `d` and the opacity attributes inside one svg string. */
export function compactSvg(svg: string): string {
  return svg
    .replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${compactPath(d)}"`)
    .replace(/(opacity)="0?(\.\d+|1|0)"/g, '$1="$2"')
}
