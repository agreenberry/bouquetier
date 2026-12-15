# Bouquetier

Watercolour wildflower frames that grow around any box. Every garden is planted at random from a small set of shared shapes, so a frame costs a few hundred DOM elements and no images. It is a decoration, and it should never be the heaviest thing on the page.

Playground, examples and every flower: <https://agreenberry.github.io/bouquetier/>

- Four layouts: `frame`, `corners`, `edge`, `crescent`.
- The flowers spill over the box's border and padding but never cover its content.
- Grows in with CSS only, respects reduced motion, and re-fits when the box is resized.
- Recolourable with CSS variables.
- Also available as a static SVG string (`toSVG`) and a React component (`<Bloom>`).

## Install

Each release on GitHub carries the built package. Install it by its URL with any package manager; nothing is built on install:

```sh
pnpm add https://github.com/agreenberry/bouquetier/releases/download/v0.2.0/bouquetier-0.2.0.tgz
npm install https://github.com/agreenberry/bouquetier/releases/download/v0.2.0/bouquetier-0.2.0.tgz
```

npm can also install from the repo itself, building it as it goes (`npm install github:agreenberry/bouquetier`). pnpm 10 refuses that unless `bouquetier` is listed in `onlyBuiltDependencies`, so use the release URL there.

It isn't on the npm registry yet; once it is, `npm install bouquetier` will do the same.

ESM only. `react` (19) is an optional peer dependency, needed only for `bouquetier/react`. Works with any bundler (Vite, webpack, Next.js, ...) and with TypeScript's `bundler` or `nodenext` module resolution.

```ts
import { bloom } from 'bouquetier'

bloom(document.querySelector('.card')!)
```

That's the whole setup: no stylesheet to import, no images to serve. The art is fetched by the bundler as a separate chunk the first time a frame is planted.

### Working on bouquetier alongside your project

To try unreleased changes in another project, pack a tarball rather than installing the folder:

```sh
cd bouquetier && npm run build && npm pack   # writes bouquetier-<version>.tgz (dist/ only)
cd ../your-project && npm install ../bouquetier/bouquetier-<version>.tgz
```

Installing the folder itself (`npm install ../bouquetier` or `"file:../bouquetier"`) links it, so your bundler resolves `react` from `bouquetier/node_modules` and the page gets two Reacts ("Invalid hook call" from `<Bloom>`). If you do link it on purpose, tell the bundler to use one copy, for example `resolve: { dedupe: ['react'] }` in Vite.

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

The frame is one absolutely positioned `<svg>` inside the element (`aria-hidden`, `pointer-events: none`) that fills its padding box. It is sized by `clientWidth`/`clientHeight`, so transforms (a `scale(0)` entrance, say) don't change it; the element must be a box (block, inline-block, flex item...), as a plain inline element has no padding-box size. If the element's computed `position` is `static`, bouquetier sets it to `relative`. The art library is loaded with a dynamic `import()` after the page, so it never blocks first paint.

### Options

```ts
bloom(el, {
  layout: 'frame',          // 'frame' | 'corners' | 'edge' | 'crescent'
  corners: ['tl', 'br'],    // for 'corners'
  edge: 'bottom',           // for 'edge'
  symmetric: false,         // for 'crescent': true mirrors the left arc onto the right (rect, oval and arch)
  shape: 'rect',            // 'rect' | 'arch' | 'oval' | an SVG path string, fitted to the element's box
  flowers: [                // what grows; strings or { kind, color }
    { kind: 'tulip', color: '#d98a7a' }, 'cosmos', 'larkspur', 'fern',
  ],
  palette: 'meadow',        // named set or array of colours, for anything without its own colour
  // palette: ['#c9a0dc', '#f4c2c2', '#fff0b3', '#a0c4dc'],
  greens: 'garden',         // 'garden' | 'sage' | 'forest' | 'olive', or any colour: every leaf and stem shade is mixed from it
  greenery: 0.5,            // 0-1: the ratio of greens to blooms; low fills the gaps with top-down blooms, high with leaves
  density: 0.5,             // 0-1: how tightly packed; the garland covers the same stretch at any density
  wildness: 0.4,            // 0-1: how loosely plants follow the outline; at 1, longer wisps reach out (always from inside a bunch)
  overlap: 20,              // px the flowers may spill inward over the box's edge; less overlap sets them further back, never crops them
  reach: 110,               // px: the farthest any plant, its head included, may grow out from the box; along an edge up to 1.25x (wildness decides how uneven things are within it)
  size: 1,                  // overall plant scale; a big size needs a bigger reach
  seed: 'meadow-417',       // omit for a new garden each load
  grow: 'visible',          // animate in once scrolled into view; true to animate at once, false not at all
})
// -> { regrow(), update(options), destroy() }
```

- Leaving out `flowers` gives a random wildflower mix with greenery and filler.
- Listing only flowers still adds suitable greenery and filler, unless the list includes greenery or filler, in which case the list is taken as complete.
- Palettes: `meadow`, `blush`, `dusk`, `sorbet` (exported as `PALETTES`), or your own array of colour strings (an unknown name, an empty array or non-string entries fall back to `meadow`, with a console warning).
- Greens: `garden`, `sage`, `forest`, `olive` (exported as `GREEN_SETS`), or any CSS colour, from which all ten green shades are mixed. A set name wins over the CSS colour of the same name: `'olive'` is the olive set, not CSS `olive` (pass `'#808000'` for that). An unknown value falls back to `garden`, with a console warning.
- `update()` changes only the options you pass, and ignores any set to `undefined`: `update({ greens: undefined })` keeps the current greens. To go back to a default, pass it (`update({ greens: 'garden' })`).
- Each problem with the options (unknown palette or flowers, an unsupported `shape` path, which falls back to `rect`) is warned about once per `bloom()` call, not on every re-fit.
- Flowers: cosmos, rose, peony, anemone, daisy, sweet pea, tulip, hyacinth, snapdragon; greenery: fern, eucalyptus, olive, sprig, grass, tendril; filler: baby's breath, queen anne's lace, larkspur, buds.
- Defaults: `layout: 'frame'`, `shape: 'rect'`, `palette: 'meadow'`, `greens: 'garden'`, `greenery: 0.5`, `density: 0.5`, `wildness: 0.4`, `overlap: 20`, `reach: 110`, `symmetric: false`, `grow: 'visible'`.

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

Flowers take their colour from the palette (or per-flower `color`), and five tones are derived from it in CSS with `color-mix()`. The greens come from the `greens` option (`GREEN_SETS` lists the named sets, as `PALETTES` does the palettes), which sets the green variables below. Any of those variables you set yourself still wins over `greens`. Everything else is a CSS variable you can set on the element, or on any ancestor:

| Variable | What it does | Default |
|---|---|---|
| `--bq-paper` | The hairline gap between petals. Set it to your background colour | `#fff` |
| `--bq-gap` | Width of that gap | `.35px` |
| `--bq-leaf` | Main leaf green | `#5f7f3f` |
| `--bq-sage` | Light sage | `#7f9a5e` |
| `--bq-dark` | Dark green | `#3d5a2a` |
| `--bq-stem` | Stems | `#46572c` |
| `--bq-euc`, `--bq-eucl` | Eucalyptus, and its light tone | `#6c9384`, `#98b8a6` |
| `--bq-olive`, `--bq-olived` | Olive leaf, and its dark tone | `#74904c`, `#536b36` |
| `--bq-wire` | Wire and tendrils | `#506238` |
| `--bq-vein` | Leaf veins | `#55703c` |
| `--bq-ink` | Dark flower centres | `#3a2430` |
| `--bq-cream` | White fillers (lace, baby's breath) | `#ffffff` |
| `--bq-shade` | Soft shadow dot under white fillers | `#c4c7c0` |
| `--bq-dew` | Pale highlight on greenery | `#dfe6dc` |
| `--bq-gold`, `--bq-amber` | Pollen and stamen details | `#e5b34a`, `#c98a2b` |

```css
.card { --bq-paper: #fbf6ee; --bq-leaf: #7d9a78; }
```

## Reduced motion

Growth is CSS only (stem dash-drawing and a scale-up from each plant's attach point, delayed by distance along the outline so the garden climbs). Under `prefers-reduced-motion: reduce` all of it is switched off and the frame simply appears. Use `grow: false` to skip the animation everywhere, or `grow: 'visible'` (the default) to wait until the element is scrolled into view. A resize or `update()` while the frame is still waiting, or still growing in, keeps the growth going; after that it re-fits without animating.

## Limits

- **`overflow: hidden` clips the garland.** The flowers grow outside the element, so the element and its ancestors up to the page need visible overflow where the frame spills out (or enough padding on the clipping ancestor).
- **`toSVG` outside a browser can't check a custom `greens` colour.** A word that is not a real CSS colour name paints black there; in a browser it is checked and falls back to `garden`.
- **No Shadow DOM.** The shared sprite and stylesheet are added to `document`, so a frame inside a shadow root can't reach its symbols.
- **Several inlined `toSVG` outputs on one page repeat symbol ids.** Each string carries the symbols it uses, so two inlined on the same page define the same ids twice. The content is identical, so this is harmless in practice, but an HTML validator will flag it.

## Budgets

Measured with `npm run measure` (it always builds first, and exits 1 if a budget is exceeded):

| What | Budget | Measured |
|---|---|---|
| Up-front JS (`bloom` and the palettes), minified and gzipped | 4 KB | 2.56 KB |
| The planter, loaded with the art (it can't plant before the art arrives), minified and gzipped | 15 KB | 13.49 KB |
| Art library, minified and gzipped, loaded after the page | 100 KB | 82.75 KB |
| One frame, 800x500 box, density 0.5: DOM elements | 400 | 394 (max over 20 seeds) |
| The same at `greenery: 1`: DOM elements, max over 20 seeds | 440 | 417 |
| The same at `greenery: 0`: DOM elements, max over 20 seeds | the default's max | 271 |
| `plant()` time, median of 50 runs | 10 ms | 2.6 ms |

The original target for the planter and `bloom` JS together was 8 KB gzipped, later 12.5 KB. Since `bloom()` can plant nothing until the art has loaded, the planter, renderer, outline walker, custom-shape parser and stylesheet now load with the art (`src/engine.ts`), and a page loads only `bloom()` up front.

## Development

```sh
npm install
npm test               # vitest
npm run test:browser   # playwright, all three engines
npm run build          # library to dist/
npm run site           # the docs site (playground, examples, flower gallery) with live reload
npm run build:demo     # the docs site to dist-demo/, deployed to GitHub Pages on every push to main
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

### Releasing

```sh
npm version minor        # or patch: bumps package.json, commits and tags
git push --follow-tags   # the docs site redeploys from main
npm pack                 # builds, then writes bouquetier-<version>.tgz
gh release create v<version> bouquetier-<version>.tgz --generate-notes
```

Then update the version in the install URLs above. Once bouquetier is on the npm registry, `npm publish` replaces the last two steps (it runs the tests and the build first).

## License

MIT
