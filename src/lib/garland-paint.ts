/* Colour shares and grow-in timing for a garland. Greens are not bloom area. */
import type { BloomColour, Scheme } from './colour'
import type { Item, ItemFamily } from './types'

type PaintBloom = {
  role: Item['role']
  form: string
  u: number
  R: number
  col: BloomColour | null
  fam: ItemFamily
}

function bloomArea(b: PaintBloom): number {
  if (b.role === 'focal' || b.role === 'secondary') {
    const k = b.form === 'tulip' ? 0.7 : b.form === 'daisy' ? 0.6 : 1
    return Math.PI * b.R * b.R * k
  }
  if (b.role === 'line') return b.R * b.R * 5
  if (b.role === 'accent') return b.R * b.R * 2.2
  if (b.role === 'filler') return b.R * b.R * 0.9
  return 0
}

function paint(blooms: PaintBloom[], S: Scheme): void {
  for (const b of blooms) {
    if (b.role === 'greenery' || b.role === 'filler') {
      b.col = null
      b.fam = 'neutral'
    } else if (b.role === 'accent') {
      b.col = S.accent
      b.fam = 'accent'
    }
  }
  const total = blooms.reduce((sum, b) => sum + bloomArea(b), 0) || 1
  let keyArea = 0
  const rank: Record<string, number> = { focal: 0, secondary: 1, line: 2 }
  const rest = blooms
    .filter((b) => b.role === 'focal' || b.role === 'secondary' || b.role === 'line')
    .sort((a, b) => rank[a.role] - rank[b.role] || bloomArea(b) - bloomArea(a))
  for (const b of rest) {
    if (keyArea / total < 0.6) {
      b.col = b.role === 'focal' ? S.key : S.keyLight
      b.fam = 'key'
      keyArea += bloomArea(b)
    } else {
      b.col = S.support
      b.fam = 'support'
    }
  }
  const donors = rest
    .filter((b) => b.role === 'secondary')
    .sort((a, b) => (b.fam === 'support' ? 1 : 0) - (a.fam === 'support' ? 1 : 0) || bloomArea(a) - bloomArea(b))
  let accentArea = blooms.filter((b) => b.fam === 'accent').reduce((sum, b) => sum + bloomArea(b), 0)
  for (const b of donors) {
    if (accentArea / total >= 0.09) break
    accentArea += bloomArea(b)
    b.col = S.accent
    b.fam = 'accent'
  }
}

function schedule(u: number, role: Item['role']): { stem: number; head: number } {
  const along = Math.round((((u % 1) + 1) % 1) * 1200)
  return { stem: along, head: along + (role === 'greenery' || role === 'line' ? 320 : 560) }
}

export { bloomArea, paint, schedule }
