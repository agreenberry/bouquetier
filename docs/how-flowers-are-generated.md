# How Flowers Are Generated

A guide to the bouquet generation pipeline — what each piece does, how they connect, and where to make changes.

## The big picture

A bouquet is a single SVG string. The user provides five inputs (seed, harmony, key colour, shape, flush), and `generate()` in `src/lib/generate.ts` turns them into the SVG plus metadata (recipe, rule checks, colour balance). Everything is deterministic: the same inputs always produce the same bouquet, because all randomness comes from a seeded PRNG.

```
User inputs ──► generate() ──► { svg, items[], checks[], shares, … }
                  │
                  ├─ rng (seeded randomness)
                  ├─ colour (scheme, harmony, palette)
                  ├─ arrangement (shape envelopes, flush recipes)
                  ├─ forms (bloom heads, spikes, filler, greenery SVG)
                  └─ geometry (path primitives, petals, circles)
```

---

## The five inputs

| Input | What it controls | Where it lives |
|-------|-----------------|----------------|
| **Seed** | All randomness — forms picked, positions, colours, tilts. Change the seed, change everything. | `src/lib/rng.ts` — `rngFrom(seed)` hashes the string and creates a `Rng` object with `.r()`, `.range()`, `.pick()`, etc. |
| **Harmony** | Which colour relationship to use — analogous, complementary, split, triadic, mono, or "any" (random pick). | `src/lib/colour.ts` — `buildScheme(rng, harmony, keyId)` returns a `Scheme` with key, keyLight, support, accent colours. |
| **Key colour** | The dominant bloom colour, or "any" to let the RNG pick one weighted by rarity. | `src/lib/colour.ts` — the `BLOOMS` array lists all palette colours with hex, deep shade, and weight. |
| **Shape** | The overall silhouette — round posy, asymmetric (Hogarth), or tall spray. | `src/lib/arrangement.ts` — `SHAPES` defines envelope functions (`env(angle)`, `near(angle)`) that bound where flowers can go. |
| **Flush** | How full the bouquet is — sprig, light, full, or heavy. Controls counts of every flower role. | `src/lib/arrangement.ts` — `FLUSH` is a recipe object per flush level with counts for focal, secondary, line, filler, accent, greenery, wisps, drapes, plus scale and reach multipliers. |

---

## The module map

### `src/lib/rng.ts` — Seeded randomness ✅ already converted

- `hashStr(s)` → 32-bit integer from a string.
- `mulberry32(a)` → a stateful `() => number` PRNG.
- `rngFrom(seed)` → the `Rng` object every other module consumes. Methods: `r()` (0–1), `range(a,b)`, `int(a,b)`, `pick(arr)`, `chance(p)`, `weighted(items, weights)`.
- `freshSeed()` → a human-readable seed like `"meadow-417"` from the `WORDS` list.

### `src/lib/colour.ts` — Palette and harmony ✅ already converted

- **`BLOOMS`** — the eight named colours (Delphinium, Larkspur, Cosmos, Blush, Poppy, Marigold, Butter, Crimson bud) plus a hard-coded `WHITE`.
- **`G`** — green constants: `sage`, `fern`, `stem`.
- **`buildScheme(rng, harmony, keyId)`** → picks key, support, accent colours obeying the harmony rule. Handles fallbacks when the palette has no valid partner (uses a tint or fern green).
- **`CLASH`** — banned colour pairs enforced by `clashes(a, b)`.
- Helper functions: `mix(hexA, hexB, t)`, `hue(hex)`, `hueDist(a, b)`, `deepOf(colour)`.

### `src/lib/geometry.ts` — Path primitives ⚠️ needs conversion

Low-level SVG helpers used everywhere:

- **`D2R`** — degrees-to-radians constant.
- **`f2(n)`** — round to 2 decimal places for compact SVG output.
- **`d\`...\``** — tagged template that interpolates numbers through `f2`.
- **`qpt(p0, c, p1, t)`** — point on a quadratic Bézier at parameter `t`.
- **`qtan(p0, c, p1, t)`** — tangent angle (in degrees) of the Bézier at `t`.
- **`clampUp(angle)`** — keeps angles between −95° and +95° (flowers point to the sky).
- **`petalD(length, width, tip)`** — returns a `d=""` string for a petal shape. Tip styles: `'point'`, `'round'`, `'notch'`.
- **`P(d, fill, stroke, sw, class, transform)`** — emits a `<path>` element.
- **`CIR(x, y, r, fill, stroke, sw, class)`** — emits a `<circle>` element.
- **`line(fill)`** — derives a stroke colour by mixing the fill toward `INK`.

### `src/lib/arrangement.ts` — Shapes and recipes ⚠️ needs conversion

- **`B`** — the binding point `{x: 320, y: 612}`, the origin that all stems converge on.
- **`SHAPES`** — three shape objects, each with:
  - `a: [minAngle, maxAngle]` — the angular spread from the binding point.
  - `env(angle)` → how far the shape's outline reaches at that angle (the outer boundary).
  - `near(angle)` → where the shape begins (inner boundary); only posy uses this (it's a dome).
  - `focal: {t, f}` — where the focal bloom sits (angle and fraction of reach).
  - Optional: `stand` (spray's aspect ratio for offsets), `greenReach`.
- **`FLUSH`** — four recipe objects (`sprig`, `light`, `full`, `heavy`), each specifying:
  - `focal: [count]` — how many focal blooms (1, 2, or 4).
  - `sec: [[count, count], ...]` — secondary bloom count options (RNG picks one).
  - `line`, `filler`, `accent`, `green` — exact counts for those roles.
  - `wisps`, `drapes` — optional (only full and heavy).
  - `scale`, `reach`, `bloom` — size multipliers.
- **`MAIN_K`** — overlap tolerance between main blooms (0.94 = at most 6% overlap).
- **`NAMES`** — display names for every flower/greenery form.
- **`dome(D, R)`** — builds the posy's circular envelope from distance `D` and radius `R`.

### `src/lib/forms.ts` — Bloom heads and along-stem forms ⚠️ needs conversion

This is where the actual SVG for each flower type is drawn. Two categories:

#### Bloom heads (`HEADS` object) — drawn in local coordinates centred at (0, 0)

Each function takes `(R, colour, rng)` and returns an SVG string.

| Form | How it's drawn |
|------|---------------|
| **Peony** | 4 concentric rings of petals (9→8→7→5), each ring shorter and lighter. Yellow dot centres. Sepals behind. |
| **Ranunculus** | 6 rings with decreasing petal count, tighter spiral. Small green centre. Sepals behind. |
| **Anemone** | 6 petals with veins. Dark central eye with ring of tiny dots. Sepals behind. |
| **Cosmos** | 8 notched petals with triple veins. Coloured centre (yellow or complementary). |
| **Daisy** | 16 narrow petals (lighter than key). Large yellow centre with orange dots. |
| **Tulip** | 3 overlapping cup-shaped panels (back, left, right) with subtle colour variation. No sepals. |

`TOPDOWN` — a Set of forms rendered top-down (scaled to `1, 0.86` to fake perspective): peony, ranunculus, anemone, cosmos, daisy. Tulip is side-on.

#### Along-stem forms — drawn in global coordinates

| Function | What it draws |
|----------|--------------|
| **`spike(b0, c0, t0, sz, col, rng, kind)`** | Line flowers (Larkspur or Veronica) that grow along a Bézier stem. Veronica: elliptical petals getting smaller toward the tip. Larkspur: 5-petal florets alternating sides, buds at the top. |
| **`filler(x, y, R, col, rng, kind, dir)`** | Filler clusters. Baby's breath: branching stems with tiny dots. Yarrow: flat-topped cluster of dots on spoke stems. |
| **`accentHead(R, col, rng, kind)`** | Small accents. Berries: cluster of spheres on stems. Buds: a pointed bud with leaves. Forget-me-nots: trio of tiny 5-petal florets. |
| **`wisp(b0, c0, t0, R, col, rng)`** | Flower sprays: a main stem that branches into small 5-petal blooms. |
| **`greenery(b0, c0, t0, rng, kind, clampFn)`** | Foliage along a curved stem. Fern: paired pointed leaves. Eucalyptus: paired ellipses. Willow: long narrow leaves. |

### `src/lib/generate.ts` — The main pipeline ⚠️ needs conversion

This is the orchestrator. It's one large function (~260 lines) that runs through these phases:

---

## The generation pipeline (step by step)

### Phase 0: Setup
- Create `rng` from seed.
- Look up the shape envelope (`SHAPES[shape]`) and flush recipe (`FLUSH[flush]`).
- Adjust flush parameters for specific shape/flush combos (e.g., spray gets wider reach, posy gets tighter reach).
- Build the colour scheme via `buildScheme()`.
- Initialise `placed[]` (collision tracking) and `items[]` (the final list of flowers).

### Phase 1: Focal group
The focal bloom(s) are placed first, at the visual centre of the shape.

- **Count:** sprig/light = 1 bloom, full = 2 (main + partner), heavy = 4 (main + 2 partners + small).
- The main bloom position comes from the shape's `focal` property.
- Partners are swung out from the main bloom at calculated angles, forming a balanced triangle.
- Small blooms are tucked behind the main bloom, drawn in a slightly deeper shade.
- Heavy flush adds extra small blooms to fill gaps.
- Spray shape: the whole focal group is lifted up the column.
- The group is centred so its weight sits on the main bloom's vertical line.

### Phase 2: Line flowers
Placed at the outer edges (`reach 0.96–1.07`) to set the bouquet's height and width. Forms: Larkspur or Veronica spire.

### Phase 3: Secondary blooms
Ring the focal group. Forms: Cosmos, Tulip, or Daisy (randomly ordered). The flush recipe picks how many (e.g., `[3,3]` or `[5]`). Each tries for clear space; if too crowded, the bloom shrinks by 8% and retries up to 4 times.

### Phase 4: Accents
Small pops of the accent colour. Forms: Berries, Buds, or Forget-me-nots. Placed with balance-weighting to even out left/right.

### Phase 5: Filler
Softens gaps between blooms. Forms: Baby's breath or Yarrow. Also balance-weighted. May inherit a colour from the scheme or stay neutral (white).

### Phase 5b: Wisps (full and heavy only)
Flower sprays that reach around the edge. Small 5-petal blooms on branching stems.

### Phase 6: Fill
Tucks tiny sprigs into the biggest remaining gaps. Uses a scoring system: the algorithm tries 40 random spots per round and picks the roomiest one, favouring spots near the main bloom. Forms: Baby's breath, tiny blooms, or leaf sprigs. Stops when no gap ≥ 8–12px remains. Cap: sprig 8, light 22, full 70, heavy 80 fills.

### Phase 7: Greenery
Foliage placed last in code but drawn first in the SVG (behind everything). Two randomly chosen forms (from fern, eucalyptus, willow). Spread evenly across the angular range with slight randomness.

### Phase 8: Drapes (full and heavy only)
Short greenery arcs from the binding point that dip to the sides, one on each side.

### Placement system

Two placement functions control where flowers land:

- **`spot(n, i, fr, r, k, pad, wa)`** — general placement. Tries random positions within the shape, checks collision distance against everything in `placed[]`. If `wa > 0`, it also does balance-weighting (picks the spot that best evens left/right weight).
- **`spotMain(n, i, fr, r)`** — focal/secondary placement. Stricter collision checking against other main blooms (uses `MAIN_K`). Gathers up to 8 clear spots and picks the one that best balances the running left/right moment.

Both use `reach(angle, fraction)` to convert (angle, fraction) into a distance from the binding point, respecting the shape's envelope and the flush's scale/reach modifiers.

### Balance tracking

A running "moment" (`bal`) tracks area × horizontal distance from the axis for every placed flower. Each subsequent placement favours the spot that brings `bal` closest to zero.

### Stem drawing

After all flowers are placed, stems are drawn as quadratic Béziers from the binding point (`B`) to each flower's position. The control point creates a natural curve. Each flower gets a `tilt` angle derived from the stem's tangent at the endpoint.

Some stems get a leaf attached at 40–55% of their length.

### SVG assembly

Items are sorted by z-order and radial distance (back items drawn first). The final SVG layers:
1. Cut stems (below the ribbon)
2. Greenery (z = 0)
3. Stems
4. Everything else (z > 0), including drapes, filler, accents, secondaries, focal blooms
5. Ribbon (a hard-coded blue bow at the binding point)

Each flower/greenery element gets a CSS animation delay (`--d`) for the grow-in animation.

### Rule checks

After assembly, `generate()` evaluates 8 florist rules and returns pass/fail for each:

1. **Odd numbers** — each variety should appear in odd quantities (focal group excepted).
2. **No banned colour pairs** — checks the scheme against `CLASH`.
3. **Largest bloom central** — focal bloom must be biggest and near-centre.
4. **Line flowers set the outline** — line flowers should reach further than main blooms.
5. **Accent near a tenth** — accent colour area should be 4–16%.
6. **Focal triangle balanced** — (when 3 focals) no angle < 30° or > 115°.
7. **Left/right balanced** — bloom area roughly even on both sides.
8. **Main blooms keep space** — worst overlap ≤ 10%.
9. **Pointing to the sky** — steepest tilt ≤ 95°.

### Colour balance

Returns `shares` — the proportion of bloom area assigned to each colour family (key, support, accent, neutral). If accent is under 6%, the outermost secondary bloom is recoloured to accent.

---

## Where to edit things

| Want to… | Edit… |
|----------|-------|
| Add a new bloom colour | `BLOOMS` array in `colour.ts`, then check `CLASH` |
| Add a new harmony rule | `buildScheme()` in `colour.ts` |
| Add a new flower form (top-down head) | Add to `HEADS` object in `forms.ts`, add to `TOPDOWN` set if top-down, add display name to `NAMES` in `arrangement.ts` |
| Add a new along-stem form | Add function in `forms.ts`, wire it into the appropriate role in `generate.ts` |
| Change flower counts for a flush level | `FLUSH` object in `arrangement.ts` |
| Add a new shape | `SHAPES` object in `arrangement.ts` — define `a`, `env()`, `near()`, `focal` |
| Change placement/collision behaviour | `spot()` or `spotMain()` in `generate.ts` |
| Change the ribbon | Hard-coded SVG in `generate.ts`, search for `data-role="ribbon"` |
| Change stem appearance | `stroke-width` values in the stem-drawing loop in `generate.ts` |
| Change animation timing | `delayBase` object in `generate.ts` |
| Add a new florist rule | `checks` array at the end of `generate()` in `generate.ts` |
| Change the SVG viewBox / framing | The frame calculation at the end of `generate.ts` |
