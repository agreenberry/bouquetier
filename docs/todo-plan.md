# TODO Plan — Breakdown and Approach

Each item from `TODO.md`, rated for friction, broken into steps, and ordered by dependency and value.

---

## Friction key

- 🟢 **Low** — isolated change, no new architecture
- 🟡 **Medium** — touches generate.ts or needs new UI, but well-contained
- 🔴 **High** — cross-cutting: new data model, state management, or refactoring dense code

---

## Phase 1: Foundation work (do first — unblocks almost everything else) ✅

### 🔴 Convert vanilla JS modules to proper TypeScript

Before tackling most TODO items, the dense `@ts-nocheck` files need to be readable and editable. The files listed in `VANILLA_TO_CONVERT.md` are `generate.ts`, `forms.ts`, `geometry.ts`, and `arrangement.ts`.

This is a prerequisite for safe editing of the generation pipeline. Every other medium/high item below touches these files.

**Steps:**
1. **`geometry.ts`** (smallest, no dependencies on other unconverted files)
   - Remove `@ts-nocheck`
   - Add parameter and return types to `d`, `qpt`, `qtan`, `clampUp`, `petalD`, `P`, `CIR`, `line`
   - Define a `Point` type (`{x: number, y: number}`) in `types.ts` and use it
   - Run `tsc --noEmit` to confirm no errors
2. **`arrangement.ts`** (depends only on geometry)
   - Remove `@ts-nocheck`
   - Type the `Shape` and `FlushRecipe` interfaces in `types.ts`
   - Type `SHAPES`, `FLUSH`, `B`, `dome()`
   - Type `NAMES` as `Record<string, string>`
3. **`forms.ts`** (depends on colour + geometry)
   - Remove `@ts-nocheck`
   - Type all `HEADS` functions as `(R: number, c: BloomColour, rng: Rng) => string`
   - Type `spike`, `filler`, `accentHead`, `wisp`, `greenery` — they all take points, sizes, colours, and rng
   - Type `TOPDOWN` as `Set<string>`
4. **`generate.ts`** (depends on everything above)
   - Remove `@ts-nocheck`
   - Type the internal placement structures (`placed`, `items`, `fpos`)
   - Define an `Item` type for the objects in `items[]`
   - Type `spot()`, `spotMain()`, `reach()`, and the balance helpers
   - Break into smaller functions if opportunities arise naturally, but don't refactor the algorithm

Each file is its own commit. Run `tsc --noEmit` and the dev server after each.

---

## Phase 2: Self-contained features (independent of each other)

### 🟢 Wrapper to export movement for the flowers with cursor and scroll

An interaction layer over the rendered SVG — flowers tilt or shift slightly in response to cursor position or scroll.

**Steps:**
1. Add a `usePointerTilt` custom hook that tracks mouse/touch position relative to the stage element
2. Apply a CSS `transform` to the stage's SVG based on pointer offset (subtle rotate/translate, e.g. ±2° tilt, ±4px shift)
3. Add a scroll-based parallax variant: on scroll, shift the SVG vertically by a fraction of scroll delta
4. Gate behind the existing `animate` toggle so reduced-motion users aren't affected
5. Consider making the effect per-flower-group (greenery moves less, focal moves more) by targeting `data-layer` and `data-role` groups — but start with the whole SVG first

### 🟢 Upload a specific flower

Let the user paste or upload an SVG path to use as a custom bloom head.

**Steps:**
1. Add a file input or paste area in the Controls panel (accepts `.svg` or text)
2. Parse the uploaded SVG to extract the `<path>` `d` attribute(s)
3. Store the custom form in state (and optionally localStorage)
4. Register it in `HEADS` as a custom entry so `generate()` can pick it
5. Add a "Custom" option to the relevant ChipGroup so the user can force it as the focal or secondary form
6. Handle the case where the uploaded SVG's coordinate system doesn't match the expected petal scale — normalize by bounding box

### 🟡 Improve the design of some of the flowers

This is open-ended. Identify which flower forms look least polished, then refine them in `forms.ts`.

**Steps (per flower):**
1. Screenshot or inspect the current rendering of each head form at multiple sizes
2. Identify issues: too few petals, unrealistic proportions, flat shading, missing details
3. Edit the drawing function in `forms.ts` — common improvements:
   - More petal count variation between layers
   - Better vein/detail lines
   - More natural colour gradients (centre vs edge)
   - Petal overlap and rotation jitter
4. Compare before/after with the same seed
5. One commit per flower form

**Good candidates to improve first:** Tulip (only 3 panels, reads a bit flat), Cosmos (veins are very uniform), Daisy (petals are all the same length).

### 🟡 Create bouquet around a shape (circle, corner, square, archway, triangle)

Add new shape envelopes that arrange flowers around the perimeter of a geometric form rather than filling it.

**Steps:**
1. Define new entries in `SHAPES` in `arrangement.ts`:
   - `circle-wreath`: `env()` returns a constant radius; `near()` returns a slightly smaller radius (flowers sit in a ring)
   - `corner`: `env()` defines an L-shaped boundary; `a` covers 0°–90° only
   - `square-frame`: `env()` maps to a rectangle's edges
2. Each new shape needs `a` (angle range), `env()`, `near()` (optional), and `focal` position
3. Add display names to `NAMES`
4. The ribbon and stem logic in `generate.ts` may need adjustment — a wreath has no single binding point, or the binding point is the centre
5. Test each shape at every flush level
6. Add to the Shape ChipGroup in Controls

### 🟡 Increase aspects like greenery

Let the user dial greenery (and potentially other roles) up or down independently of the flush level.

**Steps:**
1. Add a `greeneryLevel` slider or chip group to state (`BouquetierState`)
2. Pass it through to `generate()` as part of options
3. In `generate()`, multiply `fl.green` and optionally `fl.drapes` by the user's multiplier
4. Consider a more general "aspect overrides" object: `{ greenery: 1.5, filler: 0.5 }` so this extends naturally to other roles later
5. Wire into Controls UI — a small slider or ± buttons next to the Flush selector

### 🟡 Select which flower for the base, support, accent, and neutral

Let the user pick specific flower forms for each role instead of the RNG choosing.

**Steps:**
1. Identify the current random picks in `generate.ts`:
   - Focal: `rng.pick(['peony', 'ranunculus', 'anemone'])`
   - Line: `rng.pick(['larkspur', 'veronica'])`
   - Secondary: shuffled from `['cosmos', 'tulip', 'daisy']`
   - Accent: `rng.pick(['berries', 'buds', 'forgetme'])`
   - Filler: `rng.pick(['breath', 'yarrow'])`
   - Greenery: two picks from `['fern', 'eucalyptus', 'willow']`
2. Add optional form overrides to `GenerateOptions` and `BouquetierState`:
   ```ts
   focalForm?: string    // default: 'any'
   lineForm?: string
   secForms?: string[]
   accentForm?: string
   fillerForm?: string
   greenForms?: string[]
   ```
3. In `generate()`, use the override if provided, otherwise fall back to `rng.pick`
4. Add ChipGroups (or a collapsible "Advanced" section) in Controls for each role
5. Display the valid form options per role (e.g., focal only shows peony/ranunculus/anemone)

### 🟢 Be able to add another flower to the base, support, accent, and neutral

Expand the set of available forms per role — not UI work, just adding new drawing functions.

**Steps (per new flower):**
1. Write the head function in `forms.ts` following the existing pattern: `(R, colour, rng) => string`
2. Add to `HEADS` if it's a top-down head, or as a new function if it's an along-stem form
3. Add to `TOPDOWN` set if applicable
4. Add display name to `NAMES` in `arrangement.ts`
5. Add to the relevant `rng.pick` array in `generate.ts`
6. Test at multiple sizes and flush levels

---

## Phase 3: Editing an existing bouquet (these form a feature set)

These four items share a need: the bouquet's `items[]` must become editable state, not just a generated-and-forgotten list. They should be tackled together.

### 🔴 Edit the quantity of a flower in an existing bouquet

**Steps:**
1. Lift `items[]` into React state (or a ref that triggers re-render) so the UI can modify it
2. Build a "recipe editor" panel that lists each role's forms and counts
3. When the user changes a count:
   - If increasing: run the placement algorithm for just the new flowers (reuse `spot()`)
   - If decreasing: remove the outermost instance of that form (highest `rho`)
4. Re-render the SVG from the modified `items[]` — this means the SVG assembly logic needs to be extractable from `generate()` into a separate `renderItems(items)` function
5. Rule checks should re-run on the modified arrangement

### 🔴 Add more of each flower

This is the "increase" half of the quantity editing above — same implementation, just the additive path.

**Steps:** (same as above, specifically the "if increasing" branch)

### 🔴 Full customisation of the bouquet

The combined end-state of all the editing features: change forms, colours, counts, positions. This is the largest item.

**Steps:**
1. Make `items[]` the source of truth (not the generation options)
2. Each item needs a stable ID so React can track it
3. Build an item inspector: click a flower in the SVG → highlight it → show its properties (form, colour, position, size)
4. Allow property edits: change colour (pick from scheme or any palette colour), change form (swap head type), resize (drag or input)
5. Re-render on every edit
6. Consider a "regenerate around this" option: keep the user's edits, re-run placement for everything else

### 🟡 Move a flower's placement

Let the user drag a flower to a new position.

**Steps:**
1. Give each rendered flower group a `data-item-id` attribute in the SVG
2. Add pointer event handlers to the stage:
   - `pointerdown` on a flower group → enter drag mode
   - `pointermove` → update the item's `x, y` in state, re-derive `th` and `rho` from the new position
   - `pointerup` → commit the position, re-run stem calculation, re-render
3. The SVG coordinate system is in the viewBox space, so pointer events need to be transformed from screen coordinates to SVG coordinates using `SVGElement.getScreenCTM().inverse()`
4. Re-run collision checks and balance after the move
5. Visual feedback: ghost outline during drag, snap-back if placed outside the shape

---

## Recommended order

```
Phase 1
  └─ TS conversion (geometry → arrangement → forms → generate)

Phase 2 (can be parallelised)
  ├─ Cursor/scroll movement wrapper
  ├─ Improve flower designs
  ├─ Add new flower forms
  ├─ Greenery slider
  ├─ Form selection per role
  ├─ New shape envelopes
  └─ Upload custom flower

Phase 3 (sequential, each builds on the last)
  1. Extract renderItems() from generate()
  2. Lift items[] into editable state
  3. Quantity editing (add/remove)
  4. Move flower placement (drag)
  5. Full customisation (inspector + property edits)
```

Phase 1 is the prerequisite for safe work in Phases 2 and 3. Within Phase 2, items are independent and can be done in any order. Phase 3 items build on each other and should be done in sequence.
