import { bloom, type BloomOptions } from '../src/index.ts'
import { jsSnippet } from './snippet.ts'
import { copy, highlight } from './ui.ts'
import type { Playground } from './playground.ts'

type Example = {
  title: string
  blurb: string
  /** The element that blooms (it must carry class "target"), as it sits in the example's stage. */
  html: string
  options: BloomOptions
  /** CSS that goes with it, shown above the script. */
  css?: string
  stage?: string
  /** Shown in place of the generated bloom() call. */
  code?: string
  /** Called instead of bloom() for examples that aren't a live frame. */
  render?: (target: HTMLElement) => void
}

const STATIC_OPTIONS: BloomOptions = { layout: 'corners', corners: ['tr', 'bl'], palette: 'sorbet', seed: 'static-1' }

const EXAMPLES: Example[] = [
  {
    title: 'A quote card',
    blurb: 'The default frame in the blush palette: heavier at the corners, climbing the sides and over the top.',
    html: `<blockquote class="quote target">Earth laughs in flowers.<cite>Ralph Waldo Emerson</cite></blockquote>`,
    options: { palette: 'blush', density: 0.6, seed: 'quote-7' },
  },
  {
    title: 'A profile photo',
    blurb: 'An oval outline with a crescent on each side, kept small so it suits a 144 px circle: less reach, less overlap, smaller plants.',
    html: `<div class="avatar target">RS</div>`,
    options: { layout: 'crescent', shape: 'oval', flowers: ['anemone', 'cosmos', 'fern', 'buds'], overlap: 6, reach: 70, size: 0.7, seed: 'avatar-2' },
  },
  {
    title: 'An arched invitation',
    blurb: 'The arch shape follows a round-topped card. Dusk colours with sage greens.',
    html: `<div class="invite target"><small>Save the date</small><strong>June 14</strong><span>the walled garden</span></div>`,
    options: { shape: 'arch', palette: 'dusk', greens: 'sage', density: 0.55, seed: 'invite-3' },
  },
  {
    title: 'A meadow along a footer',
    blurb: 'One edge only. A low hedge of blooms with tall stems standing out of it; more wildness lets a few wisps wander.',
    html: `<div class="banner target">Thanks for visiting. Come back in spring.</div>`,
    options: { layout: 'edge', greenery: 0.3, density: 0.7, wildness: 0.7, reach: 90, seed: 'footer-5' },
    stage: 'padding-top:7rem;padding-bottom:3rem',
  },
  {
    title: 'On a dark background',
    blurb: 'Set --bq-paper to the background colour so the hairline gaps between petals match it, then choose light flowers and greens.',
    html: `<div class="night card target"><p>Evening primrose opens at dusk.</p></div>`,
    css: `.night { --bq-paper: #2b2230; }`,
    stage: 'dark',
    options: { layout: 'corners', corners: ['tr', 'bl'], palette: ['#f3c9c4', '#f0d58c', '#c3cce6', '#ffffff'], greens: '#9bb89a', seed: 'night-1' },
  },
  {
    title: 'A single kind, coloured by hand',
    blurb: 'Name the flowers and give any of them its own colour. Once the list has greenery or filler in it, nothing else is added.',
    html: `<div class="note target"><em>With love,</em><br />for your birthday</div>`,
    options: { layout: 'corners', corners: ['tl'], flowers: [{ kind: 'rose', color: '#b8344f' }, 'eucalyptus', "baby's breath"], density: 0.7, seed: 'rose-4' },
  },
  {
    title: 'A static SVG, as an image',
    blurb: 'toSVG() plants the same garden as a string, at build time or on the server. With bleed, the image is made big enough to hold the flowers.',
    html: `<div class="svg-host target">an &lt;img&gt; behind this box</div>`,
    options: STATIC_OPTIONS,
    code: `import { toSVG } from 'bouquetier/static'

const svg = toSVG(
  { layout: 'corners', corners: ['tr', 'bl'], palette: 'sorbet', seed: 'static-1' },
  { width: 320, height: 192 },  // the box the flowers grow around
  { bleed: true },              // make room for them in the image
)
// the viewBox is "-b -b w+2b h+2b", so place the <img>
// b px up and left of the box, and 2b px bigger
`,
    render(target) {
      import('../src/static.ts').then(({ toSVG }) => {
        const svg = toSVG(STATIC_OPTIONS, { width: target.clientWidth, height: target.clientHeight }, { bleed: true })
        const b = -Number(svg.match(/viewBox="(-?[\d.]+)/)![1])
        const img = new Image()
        img.alt = ''
        img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
        img.style.cssText = `left:${-b}px;top:${-b}px;width:${target.clientWidth + 2 * b}px;height:${target.clientHeight + 2 * b}px`
        target.prepend(img)
      })
    },
  },
]

export function examples(pg: Playground): void {
  const list = document.getElementById('example-list')!
  for (const ex of EXAMPLES) {
    const card = document.createElement('article')
    card.className = 'ex'
    const dark = ex.stage === 'dark'
    const style = ex.stage && !dark ? ` style="${ex.stage}"` : ''
    const source = ex.code ?? (ex.css ? `/* CSS */\n${ex.css}\n\n` : '') + jsSnippet(ex.options).replace(".querySelector('.card')", `.querySelector('.${ex.html.match(/class="([\w-]+)/)![1]}')`)
    card.innerHTML = `
      <div class="ex-stage${dark ? ' dark' : ''}"${style}>${ex.html}</div>
      <div class="ex-body">
        <h3></h3>
        <p></p>
        <pre><code>${highlight(source)}</code></pre>
        <div class="actions">
          <button type="button" class="copy">copy</button>
          ${ex.render ? '' : '<button type="button" class="open">open in playground</button>'}
        </div>
      </div>`
    card.querySelector('.ex-body h3')!.textContent = ex.title
    card.querySelector('.ex-body p')!.textContent = ex.blurb
    list.append(card)

    const target = card.querySelector<HTMLElement>('.target')!
    if (ex.render) ex.render(target)
    else bloom(target, ex.options)

    const copyBtn = card.querySelector<HTMLElement>('.copy')!
    copyBtn.addEventListener('click', () => copy(copyBtn, source))
    card.querySelector('.open')?.addEventListener('click', () => {
      pg.load(ex.options)
      document.getElementById('playground')!.scrollIntoView()
    })
  }
}
