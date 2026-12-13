# Bouquetier

Watercolour wildflower frames that grow around any box. Every garden is planted at random from a small set of shared shapes, so a frame costs a few hundred DOM elements and no images. It is a decoration, and it should never be the heaviest thing on the page.

Live demo: <https://agreenberry.github.io/bouquetier/>

- Four layouts: `frame`, `corners`, `edge`, `crescent`.
- The flowers spill over the box's border and padding but never cover its content.
- Grows in with CSS only, respects reduced motion, and re-fits when the box is resized.
- Recolourable with CSS variables.
- Also available as a static SVG string (`toSVG`) and a React component (`<Bloom>`).

## Install

bouquetier v2 is not on npm yet. Build it locally and depend on the folder:

```sh
cd bouquetier && npm install && npm run build
cd ../your-project && npm install ../bouquetier   # or "bouquetier": "file:../bouquetier"
```

ESM only. `react` (19) is an optional peer dependency, needed only for `bouquetier/react`.

## `bloom(el, options?)`

```ts
import { bloom } from 'bouquetier'

const handle = bloom(document.querySelector('.card')!, {
  layout: 'corners',
  corners: ['tl', 'br'],
  palette: 'blush',
  seed: 'meadow-417',
})

handle.regrow()                  // play the growth animation again
handle.update({ density: 0.8 })  // change options; replants with the same seed
handle.destroy()                 // remove the frame and stop observing
```

The frame is one absolutely positioned `<svg>` inside the element (`aria-hidden`, `pointer-events: none`). If the element's computed `position` is `static`, bouquetier sets it to `relative`. The art library is loaded with a dynamic `import()` after the page, so it never blocks first paint.

`update()` ignores options set to `undefined`; to clear `sun`, destroy the handle and call `bloom()` again.

### Options

```ts
bloom(el, {
  layout: 'frame',          // 'frame' | 'corners' | 'edge' | 'crescent'
  corners: ['tl', 'br'],    // for 'corners'
  edge: 'bottom',           // for 'edge'
  shape: 'rect',            // 'rect' | 'arch' | 'oval' | an SVG path string, fitted to the element's box
  flowers: [                // what grows; strings or { kind, color }
    { kind: 'tulip', color: '#d98a7a' }, 'cosmos', 'larkspur', 'fern',
  ],
  palette: 'meadow',        // named set or array of colours, for anything without its own colour
  density: 0.5,             // 0-1: how many plants and how tightly packed
  wildness: 0.4,            // 0-1: how loosely plants follow the outline; at 1, longer wisps reach out (always from inside a bunch)
  overlap: 20,              // px the flowers may spill inward over the box's edge; the content inside that stays clear
  reach: 110,               // px: the farthest any tip may grow out from the box (wildness decides how uneven things are within it)
  sun: undefined,           // optional: a direction ('top-right', ...) or a point { x, y } in fractions of the box; turns the bloom faces toward it, loosely
  size: 1,                  // overall plant scale
  seed: 'meadow-417',       // omit for a new garden each load
  grow: true,               // animate in; also false, or 'visible' to wait until scrolled into view
})
// -> { regrow(), update(options), destroy() }
```

- Leaving out `flowers` gives a random wildflower mix with greenery and filler.
- Listing only flowers still adds suitable greenery and filler, unless the list includes greenery or filler, in which case the list is taken as complete.
- Palettes: `meadow`, `blush`, `dusk`, `sorbet` (exported as `PALETTES`), or your own array of colours.
- Flowers: cosmos, rose, peony, anemone, daisy, sweet pea, tulip, hyacinth, snapdragon; greenery: fern, eucalyptus, olive, sprig, grass, tendril; filler: baby's breath, queen anne's lace, larkspur, buds.
- Defaults: `layout: 'frame'`, `shape: 'rect'`, `palette: 'meadow'`, `density: 0.5`, `wildness: 0.4`, `overlap: 20`, `reach: 110`, no `sun`, `grow: 'visible'`.

The sun never moves stems. It only turns the heads of side and three-quarter blooms, loosely.

## `toSVG(options, size, opts?)`

A standalone SVG string from the same planter, for build time or server rendering. It is deterministic for a given `seed`, includes the tone stylesheet and only the symbols it uses, and has no animation unless asked.

```ts
import { toSVG } from 'bouquetier/static'

const svg = toSVG({ layout: 'frame', seed: 'hello' }, { width: 800, height: 500 })
// opts: { animate?: boolean; id?: string; bleed?: number | true }
```

The garland grows outside the box, so there are two ways to use the result.

- **Inline overlay** (default, `bleed: 0`). Put the string inside the element, positioned with `position: absolute; inset: 0; overflow: visible`. The SVG's viewBox is exactly the box, and the flowers overflow it.
- **Standalone file, `<img>` or CSS background.** An image clips at its edges, so pass `bleed` (`true` means just enough for the reach, or a number of px). The viewBox becomes `-b -b w+2b h+2b`; offset the image by `b` px on each side so the box lines up.

```ts
const file = toSVG({ seed: 'hello' }, { width: 800, height: 500 }, { bleed: true })
```

`bouquetier/static` imports the art library directly (about 76 KB gzipped), so use it at build time rather than in a page bundle.

## `<Bloom>` for React

```tsx
import { Bloom } from 'bouquetier/react'

<Bloom layout="corners" corners={['tl', 'br']} seed="meadow-417" className="card">
  <p>Whatever you like.</p>
</Bloom>
```

Takes every `bloom()` option as a prop, plus `as` (element type, default `div`), `className`, `style` and `children`. It follows option changes with `update()` and cleans up on unmount.

## Recolouring

Flowers take their colour from the palette (or per-flower `color`), and five tones are derived from it in CSS with `color-mix()`. Everything else is a CSS variable you can set on the element, or on any ancestor:

| Variable | What it does | Default |
|---|---|---|
| `--bq-paper` | The hairline gap between petals. Set it to your background colour | `#fff` |
| `--bq-gap` | Width of that gap | `.35px` |
| `--bq-leaf` | Main leaf green | `#8a9a6c` |
| `--bq-sage` | Light sage | `#a3b08c` |
| `--bq-dark` | Dark green | `#5f6e48` |
| `--bq-stem` | Stems | `#56603f` |
| `--bq-euc`, `--bq-eucl` | Eucalyptus, and its light tone | `#9cb0a2`, `#bccabd` |
| `--bq-olive`, `--bq-olived` | Olive leaf, and its dark tone | `#98a68a`, `#77866b` |
| `--bq-wire` | Wire and tendrils | `#6f7a5c` |
| `--bq-vein` | Leaf veins | `#76835a` |
| `--bq-ink` | Dark flower centres | `#3a2430` |
| `--bq-cream` | White fillers (lace, baby's breath) | `#ffffff` |
| `--bq-shade` | Soft shadow dot under white fillers | `#c4c7c0` |
| `--bq-dew` | Pale highlight on greenery | `#dfe6dc` |
| `--bq-gold`, `--bq-amber` | Pollen and stamen details | `#e5b34a`, `#c98a2b` |

```css
.card { --bq-paper: #fbf6ee; --bq-leaf: #7d9a78; }
```

## Reduced motion

Growth is CSS only (stem dash-drawing and a scale-up from each plant's attach point, delayed by distance along the outline so the garden climbs). Under `prefers-reduced-motion: reduce` all of it is switched off and the frame simply appears. Use `grow: false` to skip the animation everywhere, or `grow: 'visible'` (the default) to wait until the element is scrolled into view.

## Budgets

Measured with `npm run measure` (it builds first if `dist/` is missing, and exits 1 if a budget is exceeded):

| What | Budget | Measured |
|---|---|---|
| Planter + `bloom` JS, minified and gzipped | 12.5 KB (original target 8 KB) | 12.16 KB |
| Art library, minified and gzipped, loaded after the page | 80 KB | 75.29 KB |
| One frame, 800x500 box, density 0.5: DOM elements | 400 | 388 (max 395 over 20 seeds) |
| `plant()` time, median of 50 runs | 10 ms | 0.5 ms |

The original target for the planter and `bloom` JS was 8 KB gzipped. The measured size is 12.16 KB minified and gzipped, and 8 KB is not reachable without removing features, so the enforced budget is 12.5 KB. Getting back toward 8 KB is open work. The largest pieces are the garland planter, the outline walker and `bloom()` itself. The element count includes the frame `<svg>`, its `<clipPath>` and every path, use and group.

## Development

```sh
npm install
npm test               # vitest
npm run test:browser   # playwright, all three engines
npm run build          # library to dist/
npm run build:demo     # demo page to dist-demo/
npm run measure        # the budgets above
```

### Studio and bake

The art is drawn, not generated at runtime. The dev-only studio (`studio/`) is where flowers are drawn and curated:

```sh
npm run studio   # open the studio, draw each flower and view with seeded variants,
                 # and mark the variants worth keeping (written to studio/keep.json)
npm run bake     # turn studio/keep.json into src/art/library.ts, the symbol sheet and metadata
```

A flower that doesn't read well yet stays out of the baked library; the studio is where it keeps improving.
