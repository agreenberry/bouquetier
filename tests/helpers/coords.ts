/** Every number pair found in a path d string. */
export function coordsOf(d: string): [number, number][] {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
  const out: [number, number][] = []
  for (let i = 0; i + 1 < nums.length; i += 2) out.push([nums[i], nums[i + 1]])
  return out
}

/** Points along every cubic segment of an `M..C..C..Z` path, `steps` + 1 samples each. */
export function sampleCubicPath(d: string, steps = 20): [number, number][] {
  const c = coordsOf(d)
  const out: [number, number][] = []
  let cur = c[0]
  for (let i = 1; i + 2 < c.length; i += 3) {
    const [p1, p2, p3] = [c[i], c[i + 1], c[i + 2]]
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
      out.push([0, 1].map(j => w[0] * cur[j] + w[1] * p1[j] + w[2] * p2[j] + w[3] * p3[j]) as [number, number])
    }
    cur = p3
  }
  return out
}
