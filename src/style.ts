export const STYLE_ID = 'bq-style'

const FIXED: Record<string, string> = {
  leaf: '#8a9a6c', sage: '#a3b08c', dark: '#5f6e48', stem: '#56603f',
  euc: '#9cb0a2', eucl: '#bccabd', olive: '#98a68a', olived: '#77866b',
  wire: '#6f7a5c', vein: '#76835a',
  ink: '#3a2430', cream: '#ffffff', shade: '#c4c7c0', dew: '#dfe6dc',
  gold: '#e5b34a', amber: '#c98a2b',
}

const fixedCss = Object.entries(FIXED)
  .map(([n, hex]) => `.bq-${n}{fill:var(--bq-${n},${hex})}.bq-s-${n}{stroke:var(--bq-${n},${hex})}`)
  .join('\n')

// a flower with no colour (none given, a bad value) degrades to meadow's pink, not black
export const TONE_CSS = `
.bq-l{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),white 45%)}
.bq-b{fill:var(--bq-c,#e2a0a8)}
.bq-m{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),#4a2634 18%)}
.bq-d{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),#4a2634 45%)}
.bq-v{fill:color-mix(in oklab,var(--bq-c,#e2a0a8),white 72%)}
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
