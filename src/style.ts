import { GREEN_SETS } from './greens'

export const STYLE_ID = 'bq-style'

const FIXED: Record<string, string> = {
  ink: '#3a2430', cream: '#ffffff', shade: '#c4c7c0', dew: '#dfe6dc',
  gold: '#e5b34a', amber: '#c98a2b',
}

// a fill and a stroke class for one colour: the user's --bq-<n>, else `fallback`
const rule = (n: string, fallback: string) => `.bq-${n}{fill:var(--bq-${n},${fallback})}.bq-s-${n}{stroke:var(--bq-${n},${fallback})}`
// greens fall back to the set's --bq-g-<n> (set on the root <g>), then to garden
const fixedCss = Object.entries(FIXED).map(([n, hex]) => rule(n, hex)).join('\n') + '\n' +
  Object.entries(GREEN_SETS.garden).map(([n, hex]) => rule(n, `var(--bq-g-${n},${hex})`)).join('\n')

// a flower with no colour (none given, a bad value) degrades to meadow's pink, not black
export const TONE_CSS = `
.bq-l{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),white 45%)}
.bq-b{fill:var(--bq-c,#e2a0a8)}
.bq-m{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),#4a2634 18%)}
.bq-d{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),#4a2634 45%)}
.bq-v{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),white 72%)}
.bq-s-d{stroke:color-mix(in oklab,var(--bq-c,#e2a0a8),#4a2634 45%)}
${fixedCss}
.bq-gap{stroke:var(--bq-paper,#fff);stroke-width:var(--bq-gap,.35px);stroke-linejoin:round}
`

export const GROW_CSS = `
@keyframes bq-pop{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes bq-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.bq-grow{--bq-a-pop:bq-pop;--bq-a-draw:bq-draw}
.bq-pop{transform-origin:0 0;animation:var(--bq-a-pop,none) .6s cubic-bezier(.3,1.3,.5,1) var(--d,0s) backwards;animation-play-state:var(--bq-ps,running)}
.bq-line{stroke-dasharray:1;stroke-dashoffset:0;animation:var(--bq-a-draw,none) .8s ease-out var(--d,0s) backwards;animation-play-state:var(--bq-ps,running)}
.bq-wait{--bq-ps:paused}
@media (prefers-reduced-motion:reduce){.bq-pop,.bq-line{animation:none!important}}
`
