# Bouquetier v2: watercolour floral frames for websites

Status: draft for approval · 2026-12-13

## Intent

Bouquetier becomes a small library that decorates a website with randomly grown, watercolour-style wildflowers: frames and clusters that cling to the edge of a box and, on load, grow into place like a little magic garden.

It is a decoration, not the feature. It must never be the heaviest thing on a page. The current tool is a full React app whose generator emits 0.6–3.5 MB of SVG (up to ~25,000 shapes) per bouquet; v2 starts fresh with that budget in mind.

Visual references: loose, posterised watercolour wildflower frames (rectangle and arch frames, opposite-corner clusters, mirrored crescents, a bottom-edge meadow, a single tall spray). Flat translucent shapes, no outlines, lots of white space, paint flecks drifting off the edges, palettes of dusty blue / blush / terracotta / mustard / sage. The box sits on top of the flowers and cuts them off with a hard edge.

## Goals

- **One call.** `bloom(element, options)` grows flowers around an element. A thin React wrapper (`<Bloom>`) for React sites.
- **The look from the spikes.** Built from the approved sketches (`.superpowers/brainstorm/45290-1797193364/content/flowers-v2.html`): cosmos is the benchmark; tulip, rose and peony need refinement.
- **Soft, always.** These are watercolour impressions. No pointed tips, spikes or sharp corners on any petal, leaf or sepal. Cosmos petal ends are soft scallops, not teeth.
- **Angles.** Each flower is drawn side, three-quarter and from above. The planter chooses the angle for where a bloom sits: blooms nestled close face up; blooms reaching out turn sideways.
- **Greenery and filler as impressions**, not stem-by-stem botany: fern, eucalyptus, olive, leafy sprig, grass, tendril; baby's breath, Queen Anne's lace, larkspur, buds.
- **Easy recolouring.** Any plant can be any colour at runtime; colours are never baked into the art.
- **Grows on load.** Stems draw outward, then leaves and blooms open in a wave. In the frame layout, growth climbs up and around the box from its starting corners. Respects `prefers-reduced-motion`.
- **Light.** Budgets in "Budgets" below.
- **Seeded.** Random by default; pass a seed to get the same garden every time.
- **Static export.** The same planter can return a standalone SVG string (build time / server rendering).

## Non-goals

- Botanical accuracy.
- A design UI for end users (gallery, herbarium, recipe, controls). Removed.
- v1's florist rules: bouquet shapes bound at a stem point, ribbons, harmony scoring and rule checks.
- Pointer/scroll sway (an earlier spec exists; may return later as an add-on).

## Anti-goals (failure even if it "works")

- The decoration outweighs the page: a multi-megabyte DOM, a long main-thread task on load, layout shift.
- Anything pointy or spiky.
- Repetition visible at a glance.
- Requiring a framework, or changing the decorated element's layout or flow.
- Flowers drawn over the element's content.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Draw a plant library in the visitor's browser on first use, then stamp copies | Endless variety, but every visitor runs the drawing code and an ugly variant can slip through |
| B | Paint everything onto one `<canvas>` | Tiny DOM, but the growing animation needs a hand-written frame loop, resize means repainting, and there is no clean SVG export |
| **C** | **Curated, pre-drawn plant library plus a tiny runtime planter** | **Smallest and fastest on the site; only approved variants ever appear. Finite shapes, hidden by recolour, flip, scale, angle and mixing** |

**Chosen: C.** It is what v1 was reaching for, it fits "cheap decoration" best, and curation fixes ugly variants (e.g. the spikes) at the source.

## Design

### 1. Three parts

```
studio/        dev only, never shipped
  draw/        the plant drawing code (grown from the spike)
  index.html   preview page: every plant × angle × variant, rerollable; mark keepers
  keep.json    the curated list: plant, angle, seed (reproducible)
  bake.ts      `npm run bake` → writes src/art/library.ts

src/           the package
  art/library.ts   generated: SVG <symbol>s + metadata (do not hand-edit)
  planter/         layout, placement, colour, animation, resize
  bloom.ts         bloom(el, options) → handle
  to-svg.ts        toSVG(options, size) → string
  react.tsx        <Bloom>
```

- **Studio** is where drawing quality lives. The drawing code runs only here. Reroll, compare, keep the good ones. Baking is deterministic from `keep.json`.
- **Art library** is a generated module of `<symbol>` elements, one per kept variant, plus metadata per symbol: plant, role (bloom / greenery / filler), angle, attach point (where the stem meets it), and rough size.
- **Planter** is the only runtime code that does work: choose plants, place them along the outline, assign colours and angles, emit `<use>` elements and stems, and animate.

### 2. Recolouring

Art paths carry tone classes, not colours. Each `<use>` sets one CSS variable and the tones are derived from it:

```css
.bq-l { fill: color-mix(in oklab, var(--bq-c), white 45%); }   /* light */
.bq-b { fill: var(--bq-c); }                                     /* base  */
.bq-m { fill: color-mix(in oklab, var(--bq-c), #4a2634 18%); }  /* mid   */
.bq-d { fill: color-mix(in oklab, var(--bq-c), #4a2634 45%); }  /* deep  */
.bq-v { fill: color-mix(in oklab, var(--bq-c), white 72%); }    /* veil  */
```

Greens and fixed details (the cosmos's dark centre, the Queen Anne's lace dot) use their own classes with defaults that can be overridden (`--bq-green`, etc.). Opacity stays in the art. The tone offsets above come from the spike's `tones()` and may be tuned.

### 3. Options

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
  density: 0.5,             // 0–1: how many plants and how tightly packed
  wildness: 0.4,            // 0–1: how loosely plants follow the outline; at 1, tall stems and wisps break out
  size: 1,                  // overall plant scale
  seed: 'meadow-417',       // omit for a new garden each load
  grow: true,               // animate in; also false, or 'visible' to wait until scrolled into view
})
// → { regrow(), update(options), destroy() }
```

- Leaving out `flowers` gives a random wildflower mix with greenery and filler.
- Listing only flowers still adds suitable greenery and filler, unless the list includes greenery or filler, in which case the list is taken as complete.
- Defaults: `layout: 'frame'`, `shape: 'rect'`, `palette: 'meadow'`, `density: 0.5`, `wildness: 0.4`, `grow: 'visible'`.

### 4. Layout

- **Outline.** The shape fitted to the element's box, measured as a path you can walk by distance. Every plant has an anchor on it: a side and a distance from the nearest corner, so it can be re-placed on resize.
- **Layouts** are weightings along the outline:
  - frame: everywhere, heavier at corners
  - corners: clusters around chosen corners that taper along both edges
  - edge: one side, meadow-style
  - crescent: two mirrored arcs on the left and right
- **Planting** mirrors the spike: big blooms crowd the heavy spots, greenery and filler run along the thinner stretches, and a few wisps reach out. Plants are anchored just inside the outline and lean outward.
- **density** controls plants per length of outline and how much they overlap.
- **wildness** controls how far stems may reach past the outline, how widely their angles spread, and how many tall stragglers and wisps appear. At 0 the outer silhouette is tidy and even.
- **Clipping.** The inside of the shape is clipped out of the decoration, so flowers never cover the element's content, whatever its background (even transparent). This is the hard white cut in the references.
- **Angles.** Blooms on short stems near the outline mostly face up; blooms on longer stems mostly turn to side or three-quarter, rotated along their stem.

### 5. Rendering and growth

- One shared hidden `<svg>` per page holds the symbols. It is injected once, however many frames exist.
- The art module is loaded with a dynamic `import()` after the page, so it never blocks first paint.
- Each frame is one absolutely positioned `<svg>` inside the element, with:
  - `aria-hidden`, `pointer-events: none` and `overflow: visible`
  - one plain `<path>` per stem
  - one `<use>` per plant head, leaf group, or greenery/filler piece
- If the element's computed position is `static`, it is set to `relative`. This is documented.
- Growth is CSS only:
  - stems use stroke-dash drawing
  - plants use a scale-up from their attach point
  - delays follow distance along the outline from the starting corner(s), so the garden visibly climbs
  - in the frame layout, growth starts at the bottom corners and travels up the sides and over the top
- Paint flecks are a few small shared symbols.

### 6. Resize

A `ResizeObserver` re-places plants from their stored anchors when the box changes, without re-randomising or re-animating. If the outline's length changes by more than about 40%, the garden re-plants with the same seed so density stays right.

### 7. Static export

`toSVG(options, { width, height })` runs the same planter and returns a standalone SVG string. The string includes the tone stylesheet and only the symbols it uses, with no animation by default.

## Budgets (to verify, not yet measured)

| What | Budget |
|---|---|
| Planter + `bloom` JS | ≤ 8 KB gzipped |
| Art library | ≤ 80 KB gzipped, loaded after the page |
| A full frame, 800×500 box, density 0.5 | ≤ 400 DOM elements; no per-plant unique path data |
| Planting time | ≤ 10 ms on a mid-range laptop |

A `npm run measure` script reports all four. If the art budget fails, the levers are, in order:
1. integer coordinates in symbols
2. fewer points per petal
3. fewer variants per plant

## Risks to check first

- **Recolouring inside `<use>`.** It depends on two things:
  - CSS variables being inherited into `<use>` copies
  - `color-mix()` working in class-based fills there
  
  Prove this in Chrome, Safari and Firefox before baking any art. The fallback is to bake each symbol's five tone slots as separate CSS variables set per `<use>`.
- **The art budget.** Bake one plant of each kind early and measure it before curating the full set.

## Plant list (first release)

- **Blooms:** cosmos, tulip, rose, peony, each in side, three-quarter and from above.
- **Greenery:** fern, eucalyptus, olive, leafy sprig, grass, tendril.
- **Filler:** baby's breath, Queen Anne's lace, larkspur, buds.
- **Variants:** about 3 per plant and angle, curated in the studio.

More species (anemone, ranunculus, poppy, lavender) are added later through the studio.

## Drawing rules (studio)

- Petals are smooth closed shapes; the smoothing must never overshoot into a point. Ruffled edges are gentle lobes.
- 2–4 flat translucent tones per bloom, no strokes on petals.
- Leaves and sepals have rounded ends.
- White fillers get a soft grey-green shadow dot so they read on light backgrounds.
- Tulip, rose and peony: refine in the studio until they read as clearly as the cosmos. Known issues:
  - tulip side reads as a poppy bud
  - tulip three-quarter stamens look like scratches
  - rose side has a pale band that looks like a stripe
  - peony side is shapeless

## Repo changes

- Existing uncommitted work on `ts-convert-vanilla` is preserved first (see open question).
- v2 is built on a new branch.
- Removed:
  - the React UI (`src/components`, `App.tsx`, `main.tsx`)
  - the old generator (`src/lib`)
  - `legacy-index.html`, `VANILLA_TO_CONVERT.md`, the old TODO docs
  
  All of it stays in git history.
- `rng.ts` (seeded randomness) is carried over.
- `.superpowers/` is added to `.gitignore`.
- The GitHub Pages deploy becomes a small demo page showing each layout. The studio runs locally only.
- The package builds to `dist/` (ESM + types) with Vite library mode. Publishing to npm is a separate step.

## Left to the builder

- Exact tone offsets.
- The symbol metadata format.
- The outline-walking implementation.
- Weighting curves for each layout.
- Animation timings.
- The palette names and colours (start from the spike's four sets).
- How the studio records keepers.
