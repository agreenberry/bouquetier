/* Watercolour ribbon bow for the bouquet binding. Loops, knot, and tails. */
import { mix } from './colour'
import {
  BODY,
  DEEP,
  LIGHT,
  SHADOW,
  cubicPts,
  ellipse,
  paintRibbon,
  veil,
  wash,
} from './ribbon-path'
import type { Pt } from './ribbon-path'

const loopW = (t: number) => {
  const gather = Math.min(1, Math.min(t, 1 - t) / 0.16)
  return 2.15 + 2.85 * gather + 0.65 * Math.sin(Math.PI * t) * gather
}
const tailW = (t: number) => 4.65 - 0.2 * t

function bury(arc: Pt[], start: Pt, end: Pt): Pt[] {
  const a = arc[0]
  const b = arc[arc.length - 1]
  const a2 = arc[Math.min(3, arc.length - 1)]
  const b2 = arc[Math.max(0, arc.length - 4)]
  const lead = cubicPts(
    start,
    { x: (start.x + a.x) / 2, y: (start.y + a.y) / 2 },
    { x: a.x - (a2.x - a.x) * 0.3, y: a.y - (a2.y - a.y) * 0.3 },
    a,
    5,
  )
  const tail = cubicPts(
    b,
    { x: b.x + (b.x - b2.x) * 0.3, y: b.y + (b.y - b2.y) * 0.3 },
    { x: (end.x + b.x) / 2, y: (end.y + b.y) / 2 },
    end,
    5,
  )
  return [...lead.slice(0, -1), ...arc, ...tail.slice(1)]
}

function loopCenter(side: 'left' | 'right'): Pt[] {
  if (side === 'left') {
    const gap = 0.42
    const arc = ellipse(-22.5, -1.2, 18.5, 14.2, -gap, -gap - (Math.PI * 2 - gap * 2), 40, -0.16)
    return bury(arc, { x: -2.2, y: -1.2 }, { x: -1.6, y: 2.2 })
  }
  const gap = 0.48
  const arc = ellipse(19.2, 1.6, 16.2, 12, Math.PI + gap, Math.PI - gap + Math.PI * 2, 36, 0.2)
  return bury(arc, { x: 2.4, y: -0.4 }, { x: 2, y: 2.8 })
}

function loopRibbon(side: 'left' | 'right'): string {
  const fill = side === 'left' ? mix(BODY, '#FFFFFF', 0.1) : BODY
  return paintRibbon(loopCenter(side), loopW, fill, 0.9, {
    shades: [
      { t0: 0.07, t1: 0.93, side: -1, opacity: 0.3 },
      { t0: 0.56, t1: 0.96, side: 1, opacity: 0.36 },
      { t0: 0.44, t1: 0.58, side: 1, opacity: 0.4 },
    ],
    sheens: [{ t0: 0.02, t1: 0.5, bias: 0.55, opacity: 0.6 }],
  })
}

const KNOT =
  'M-9.2 -2.4C-10.4 -5.4 -5.4 -6.6 0 -6C5.6 -6.8 10.2 -5.2 9.6 -2.2C10.6 0.2 9.4 2.8 10 4.4C6.8 6.4 2.4 5.8 0 6C-3.4 6.4 -7.6 6.2 -9.4 4.2C-10.8 1.8 -10.4 -0.2 -9.2 -2.4Z'
const PINCH = 'M-1.05 -4.6C0.9 -3.6 1.35 0.4 0.3 4.8C-0.7 3 -1.6 0.2 -1.9 -4Z'
const GLEAM = 'M-6.8 -1.6C-4.6 -4.4 -0.8 -5 1.8 -3.8C-0.6 -3.4 -3.8 -1.8 -5.4 0.2Z'
const KNOT_SHADE = 'M-7.6 1.2C-4 2.6 4 2.8 7.8 1C8.6 3.2 5.2 5.4 0.4 5.6C-3.6 5.8 -7.8 4.4 -8.8 2.6C-8 2 -7.6 1.6 -7.6 1.2Z'
const KNOT_FOLD = 'M-7.2 -0.6C-3.2 -1.5 3.4 -1.3 7.8 -0.3C7.4 0.9 3.2 1.3 -0.2 1.1C-3.8 0.9 -6.8 0.4 -7.2 -0.6Z'

function knot(): string {
  return (
    wash(KNOT, mix(BODY, DEEP, 0.2), 0.98) +
    veil(KNOT_SHADE, DEEP, 0.26) +
    veil(KNOT_FOLD, SHADOW, 0.22) +
    veil(PINCH, DEEP, 0.36) +
    veil(GLEAM, LIGHT, 0.7)
  )
}

export function ribbonBow(): string {
  const leftTail = cubicPts({ x: -3.8, y: 1 }, { x: -8.5, y: 14 }, { x: -16.5, y: 32 }, { x: -11, y: 52 }, 18)
  const rightTail = cubicPts({ x: 4.6, y: 1.4 }, { x: 12, y: 15 }, { x: 17, y: 28 }, { x: 12.5, y: 43 }, 18)
  const tails =
    paintRibbon(leftTail, tailW, BODY, 0.9, {
      notch: 7.4,
      skew: 1.8,
      shades: [{ t0: 0.08, t1: 0.96, side: -1, opacity: 0.3 }],
      sheens: [{ t0: 0.05, t1: 0.82, bias: 0.4, opacity: 0.48 }],
      crease: 0.7,
    }) +
    paintRibbon(rightTail, tailW, mix(BODY, DEEP, 0.06), 0.9, {
      notch: 5.8,
      skew: -1.6,
      shades: [
        { t0: 0.06, t1: 0.5, side: -1, opacity: 0.28 },
        { t0: 0.52, t1: 0.96, side: 1, opacity: 0.32 },
      ],
      sheens: [
        { t0: 0.04, t1: 0.46, bias: 0.38, opacity: 0.48 },
        { t0: 0.54, t1: 0.9, bias: -0.48, opacity: 0.52 },
      ],
      crease: 0.5,
    })
  return loopRibbon('left') + loopRibbon('right') + tails + knot()
}
