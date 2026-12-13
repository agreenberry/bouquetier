# Bouquetier v2: watercolour floral frames for websites

Status: draft for approval · 2026-12-13

## Intent

Bouquetier becomes a small library that decorates a website with randomly grown, watercolour-style wildflowers: frames and clusters that cling to the edge of a box and, on load, grow into place like a little magic garden.

It is a decoration, not the feature. It must never be the heaviest thing on a page. The current tool is a full React app whose generator emits 0.6–3.5 MB of SVG (up to ~25,000 shapes) per bouquet; v2 starts fresh with that budget in mind.

Visual references: loose, posterised watercolour wildflower frames (rectangle and arch frames, opposite-corner clusters, mirrored crescents, a bottom-edge meadow, a single tall spray). Flat translucent shapes, no outlines, lots of white space, paint flecks drifting off the edges, palettes of dusty blue / blush / terracotta / mustard / sage. The box sits on top of the flowers and cuts them off with a hard edge.

## Goals

- **One call.** `bloom(element, options)` grows flowers around an element. A thin React wrapper (`<Bloom>`) for React sites.
- **The look from the spikes.** Built from the approved sketches in `.superpowers/brainstorm/45290-1797193364/content/`:
  - `painted-v13.html` is the reference for the flowers, greenery and garland.
  - `flowers-v2.html` is the reference for greenery and filler.
- **Soft, always.** These are watercolour impressions. No pointed tips, spikes or sharp corners on any petal, leaf or sepal. Cosmos petal ends are soft scallops, not teeth.
- **Angles.** Each open flower is drawn side, three-quarter and from above. Spike flowers (hyacinth, snapdragon, larkspur) have one view and a few variants. The planter chooses the angle for where a bloom sits: blooms nestled close face up; blooms reaching out turn sideways.
- **Friends, not stragglers.** Plants grow together in tight garlands that interweave: stems cross, and greenery threads in front of and behind blooms. A garland thins out at its ends; it never scatters into lonely, isolated plants. Even the wildest wisps start from inside a bunch.
- **Up and around the box.** Garlands climb along the box's edges and spill onto its border, never onto its content.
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
  wildness: 0.4,            // 0–1: how loosely plants follow the outline; at 1, longer wisps reach out (always from inside a bunch)
  overlap: 20,              // px the flowers may spill inward over the box's edge; the content inside that stays clear
  reach: 110,               // px: the farthest any tip may grow out from the box (wildness decides how uneven things are within it)
  sun: undefined,           // optional: a direction ('top-right', …) or a point { x, y } in fractions of the box; turns the bloom faces toward it, loosely
  size: 1,                  // overall plant scale
  seed: 'meadow-417',       // omit for a new garden each load
  grow: true,               // animate in; also false, or 'visible' to wait until scrolled into view
})
// → { regrow(), update(options), destroy() }
```

- Leaving out `flowers` gives a random wildflower mix with greenery and filler.
- Listing only flowers still adds suitable greenery and filler, unless the list includes greenery or filler, in which case the list is taken as complete.
- Defaults: `layout: 'frame'`, `shape: 'rect'`, `palette: 'meadow'`, `density: 0.5`, `wildness: 0.4`, `overlap: 20`, `reach: 110`, no `sun`, `grow: 'visible'`.

### 4. Layout

- **Outline.** The shape fitted to the element's box, measured as a path you can walk by distance. Every plant has an anchor on it: a side and a distance from the nearest corner, so it can be re-placed on resize.
- **Layouts** are weightings along the outline:
  - frame: everywhere, heavier at corners
  - corners: clusters around chosen corners that taper along both edges
  - edge: one side, meadow-style
  - crescent: two mirrored arcs on the left and right
- **Planting** follows sketch four's garland.
  - **Corners.** Each heavy spot (a corner) gets a knot of the largest blooms with greenery fanning behind.
  - **Arms.** From the knot, a garland walks along each arm of the outline. Each step is shorter than the plants are wide, so every plant touches its neighbours. Each step places:
    - a bloom or filler, leaning outward and along the arm
    - one or two greenery pieces tucked around it
  - **Thinning.** Plant size, not spacing, shrinks toward the arm's end, and the garland finishes with small trailing pieces that follow the edge.
  - **Weaving.** Draw order overlaps between greenery, filler and blooms, so about a quarter of the greenery lands in front.
  - **Wisps.** These start from an existing plant's anchor inside the bunch.
  - **Growth habit (creative licence).** Stems grow by habit, leaning from "up" toward "out of the box".
    - Blooms lean up the most, filler less, and greenery hugs its edge.
    - So plants climb the sides like a vine, rise along the top, and lie along the bottom edge.
    - Some trailing plants hang down from side and bottom edges: tendrils, eucalyptus, olive, buds, sweet pea, baby's breath.
  - **The sun (optional).** It never moves stems. It only turns the heads of side and three-quarter blooms, and only loosely:
    - Each head turns 25–50% of the way toward the sun, plus or minus about 14° of its own, and never more than 40° in total.
    - Face-on blooms are unaffected.
    - With no `sun`, heads simply follow their stems.
  - **No bare bases.** Every stem starts on the box, either on its border or just under it, never out in open space.
    - The planter moves each stem's base onto the box outline.
    - Any stem that can't start there gets a tucked bloom placed over its base.
  - **Reach.** Plant lengths scale with `reach`, and each one is capped so its tip, including the bloom head, stays within `reach` of the box.
    - Plants that run along an edge can go up to 1.25 × `reach`.
    - Wisps from `wildness` obey `reach` too.
    - Still to tune: at a large reach, the greenery outgrows the blooms. Long reaches should let some blooms ride out on longer stems.
  - **Always out of the box.** No plant ever points into the box.
    - Each direction must leave the box by a minimum angle: greenery 15°, filler 10°, blooms 0°. At a corner, leaving through either edge counts.
    - Anything that would point inward, or lie flat along the edge, is turned to the nearest allowed direction. This wins over every other direction rule.
    - Greenery also curls away from the box, never back toward it.
    - Greenery that points inward or lies flat reads as fallen, not growing.
  - **Tucked blooms.** Stemless heads of rose, peony, cosmos, anemone, sweet pea and daisy fill the garland's gaps and overlay it a little.
    - Placement: the planter walks each arm, finds spots with no bloom head nearby, and tucks one in, shrinking toward the arm's end. A few more go on top of each corner knot.
    - Look: drawn above everything else, mostly facing up (about two-thirds), the rest three-quarter.
    - Density raises how many get tucked.
    - Tulips, spike flowers and filler are never tucked.
    - Cost: none. Heads and stems are already separate (the planter draws stems), so a tucked bloom is just a head placed without its stem.
  - **Stems** are never straight: every stem has a gentle C or S curve and is thin (about 0.9).
  - **Leaf bed.** A continuous bed of small leaf clusters runs along every arm and around each corner knot, drawn over the stems and under the blooms, so no stem base looks bare. It is made from a few shared symbols, so it costs almost nothing.
  - **Draw order.** Back greenery, then stems, then the leaf bed, then everything else by depth.
  - **Knots.** Corner knots use the fuller blooms (rose, peony, cosmos, anemone, sweet pea). Tulips appear only along the arms.
- **density** controls how far the garlands run along the outline, the step length (how tightly they pack), and the size of the corner knots.
- **wildness** controls stem lengths, the spread of angles, and how many wisps there are and how long they get. At 0 the outer silhouette is tidy and even.
- **Layouts in the sketch.**
  - corner wrap: a heavy corner climbing one side, plus a lighter opposite corner
  - frame: four corners whose arms meet, growing from the bottom corners up and over the top
- **Clipping.** The decoration is clipped to stay outside the shape inset by `overlap`. So flowers spill over the box's border and padding but never cover its content, whatever its background (even transparent). The decoration layer sits above the element; the clip edge is the hard cut in the references.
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

- **Open blooms:** cosmos, rose, peony, anemone, daisy and sweet pea, each in side, three-quarter and from above. Tulip in side and three-quarter only (never from above).
- **Spike blooms:** hyacinth and snapdragon, each one view with variants.
- **Greenery:** fern, eucalyptus, olive, leafy sprig, grass, tendril.
- **Filler:** baby's breath, Queen Anne's lace, larkspur, buds.
- **Variants:** about 3 per plant and angle, curated in the studio.

More species (anemone, ranunculus, poppy, lavender) are added later through the studio.

## Drawing rules (studio)

The method that worked in sketch four is painter-first:
1. A hand-shaped silhouette for each flower and angle (a list of points, smoothed).
2. Inside it, a few shapes for structure: a lit side (light from the upper left), a shadow side, dark slivers where petals part, and a highlight on rolled edges.
3. Variation only nudges the points (about 1px), the width and the tilt. It never assembles a flower from random parts.

Flowers built from generic stacked primitives (rings of identical petals, stacked translucent crescents) are what made the earlier tulip, rose and peony unreadable. Don't use them.

**Paper gaps.** For many-petalled flowers (rose, peony), each petal is a separate, opaque wash with a hairline of bare paper around it (a very thin paper-coloured edge: `--bq-paper`, width `--bq-gap`, default about 0.35px; thicker lines looked like cut-outs). There are no translucent overlaps, which average into a blob. The values step clearly from a dark heart to lit outer petals. The gap costs no extra shapes.

Other rules:

- Petals are smooth closed shapes; the smoothing must never overshoot into a point. Ruffled edges are gentle lobes.
- 2–4 flat translucent tones per bloom, no strokes on petals.
- Leaves and sepals have rounded ends.
- Filler heads keep a fixed size: a Queen Anne's lace umbel is about 28–38 units across, and baby's breath sprays stay within about 70 units. No setting (`reach`, `wildness`, `density`, `size`) makes a filler head grow out of proportion to the blooms. Only its stem gets longer.
- Greenery is lush, not sticks: big overlapping leaves angled toward the tip, set close together, with a thin, light, curving stem mostly hidden beneath them.
- White fillers get a soft grey-green shadow dot so they read on light backgrounds.
- Petals seen from above use a spoon shape (narrow base, round end), never a tapering point.
- Flat, matte washes. No gloss: no bright highlight streaks or hard shadow streaks, which read as shiny plastic.
- No prong-like details: no spiky sepals under blooms, no stick stamens that read as teeth.
- Keep blooms to scale with each other. In sketch six, a side tulip is about 38 units tall, against a rose cup of about 49.
- Fix how a flower looks by reshaping its outline, never by adding layers. Shapes per bloom stay roughly 7–16.
- Sketch thirteen (`painted-v13.html`) is the current reference for tulip, rose, peony and sweet pea: a starting point to keep refining in the studio, not the finish.

## If a flower still isn't right

A flower that doesn't yet read well doesn't block the release. It stays out of the baked library, and the first release ships with the flowers that do read well. The studio is where it keeps improving.

## Repo changes

- All existing flower work, including this doc and the sketches, is committed on `ts-convert-vanilla` first (decided).
- v2 is built on a new branch.
- Removed:
  - the React UI (`src/components`, `App.tsx`, `main.tsx`)
  - the old generator (`src/lib`)
  - `legacy-index.html`, `VANILLA_TO_CONVERT.md`, the old TODO docs
  
  All of it stays in git history.
- `rng.ts` (seeded randomness) is carried over.
- The brainstorm sketches stay tracked as the visual reference. Only `.superpowers/brainstorm/*/state/` (server state) is ignored.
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
