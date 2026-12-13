# Floral Frames (Bouquetier v2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the bulky React bouquet app with a small library, `bloom(el, options)`, that grows watercolour wildflower garlands around a box from a curated, pre-drawn symbol library.

**Architecture:** There are three parts.
- **Studio** (dev only): holds the drawing code ported from the approved sketch, a preview page and `keep.json`. `npm run bake` turns the kept variants into `src/art/library.ts`: `<symbol>` markup plus metadata.
- **Planter** (`src/planter/`): pure functions that turn options, a box size and the art metadata into placed pieces, then into SVG markup.
- **DOM layer** (`src/bloom.ts`): loads the art with a dynamic `import()`, injects one shared sprite per page, mounts one `<svg>` per frame, and handles growth, resizing and teardown.

**Tech Stack:**
- TypeScript 6 and Vite 8 (library mode)
- Vitest with happy-dom (unit and DOM tests)
- Playwright for cross-browser rendering tests and bounding boxes during the bake
- tsx to run scripts
- No runtime dependencies. React is an optional peer, used only by `./react`.

**Spec:** `docs/superpowers/specs/2026-12-13-floral-frames-design.md`
**Visual reference:** `.superpowers/brainstorm/45290-1797193364/content/painted-v13.html` ("the sketch"). Line numbers below refer to this file.

## Global Constraints

- **Budgets:**
  - planter + `bloom` JS ≤ 8 KB gzipped
  - art library ≤ 80 KB gzipped, loaded after the page
  - a full frame (800×500 box, density 0.5) ≤ 400 DOM elements
  - planting ≤ 10 ms
- **Colour:** never baked into art. Art paths carry tone classes only (`bq-l`, `bq-b`, `bq-m`, `bq-d`, `bq-v`, plus the fixed classes in Task 3). Each `<use>` sets `--bq-c`.
- **Softness:** no pointed tips, spikes, prongs, stick stamens, gloss streaks or strokes on petals. Leaves and sepals have rounded ends. Smoothing never overshoots.
- **Paper gaps:** many-petalled blooms use opaque petals with stroke `var(--bq-paper)` at width `var(--bq-gap)`, default `0.35px`.
- **Shapes per bloom:** roughly 7–16.
- **Filler heads:** fixed size. A Queen Anne's lace umbel is 28–38 units across, and a baby's breath spray is ≤ 70 units. No option enlarges a filler head except `size`.
- **The decorated element:**
  - its layout and flow are never changed, except `position: static` → `relative`
  - the frame `<svg>` is `aria-hidden="true"`, `pointer-events: none`, `overflow: visible`
  - flowers never cover the area inside the shape inset by `overlap`
- **Motion:** growth is CSS-only, and nothing animates under `prefers-reduced-motion: reduce`.
- **Defaults:** `layout: 'frame'`, `shape: 'rect'`, `palette: 'meadow'`, `density: 0.5`, `wildness: 0.4`, `overlap: 20`, `reach: 110`, `sun: undefined`, `size: 1`, `grow: 'visible'`.
- **Angles:** degrees, with 0 = +x and −90 = up (screen coordinates, y down), as in the sketch.
- **Old code:** stays in git history only. Don't import anything from the removed `src/lib` except `rng.ts`.
- **Commits:** end every commit message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **The element has no size at mount** (`display: none`, or 0×0, or not yet laid out). `bloom()` must not throw or plant NaNs. It plants once `ResizeObserver` reports a non-zero size. Test in Task 13.
2. **`flowers` names a kind that is unknown or not in the baked library** (a flower left out under "If a flower still isn't right"). It is skipped with one `console.warn`. If nothing usable is left, the default mix is used. It never throws. Test in Task 8.
3. **Tiny boxes or a huge overlap** (120×60 box, `overlap: 200`). Inset is clamped to just under half the smaller side, there are no NaN coordinates, and the clip path is still valid. Test in Task 12.
4. **Several frames on one page, then destroying some.** The sprite is injected exactly once. Clip-path ids are unique per frame. `destroy()` removes only its own `<svg>`. Test in Task 13.
5. **`update()`/`destroy()` called before the art import resolves.** No `<svg>` is mounted after `destroy()`. The last `update()` wins. Test in Task 13.

---

## File Structure

```
studio/                         dev only, never shipped
  vite.config.ts                serves studio/index.html; POST /keep writes keep.json
  index.html, studio.ts         preview grid: every kind × view × seed, reroll, keep toggles
  draw/paint.ts                 tone/fixed class tokens, P/G/PG/line helpers, number formatting
  draw/shapes.ts                smooth, petal, crescent, blob, spoon, frag, curve, at, J/S, leaf
  draw/flowers.ts               9 blooms
  draw/greenery.ts              6 greenery
  draw/filler.ts                QA lace head, baby's breath head, larkspur, buds
  draw/extras.ts                leaf-bed clusters, flecks, stem leaf
  draw/index.ts                 DRAWERS registry
  keep.json                     curated list
  bake.ts                       → src/art/library.ts (Playwright for bboxes)
src/
  types.ts                      shared types (Task 1)
  rng.ts                        moved from src/lib/rng.ts
  style.ts                      TONE_CSS, GROW_CSS (Task 2)
  art/library.ts                generated
  planter/outline.ts            shapes → walkable outline
  planter/options.ts            defaults, palettes, flowers list
  planter/directions.ts         habit, clampOut, faceSun, curl side
  planter/garland.ts            knot/arms/tails/bed/tucks/wisps → Piece[]
  planter/layouts.ts            frame/corners/edge/crescent → garland calls + delays
  planter/plant.ts              plant() = layouts + garland
  planter/render.ts             Piece[] → SVG markup
  bloom.ts                      DOM layer
  static.ts                     toSVG()
  react.tsx                     <Bloom>
  index.ts                      exports bloom + types
tests/                          vitest; tests/browser/ for Playwright
demo/index.html, demo/main.ts   GitHub Pages demo
scripts/measure.ts              the four budgets
```

---

### Task 1: Clear the old app and set up the package skeleton

**Files:**
- Delete:
  - `src/components/`
  - `src/App.tsx`, `src/main.tsx`
  - `src/lib/` (after moving `rng.ts`)
  - `src/bouquetier.css`, `src/react.ts`
  - `legacy-index.html`, `VANILLA_TO_CONVERT.md`, `TODO.md`
  - `docs/todo-plan.md`, `docs/how-flowers-are-generated.md`
  - `index.html`, `public/icons.svg`
- Move: `src/lib/rng.ts` → `src/rng.ts` (unchanged)
- Create: `src/types.ts`, `src/index.ts`, `tests/rng.test.ts`, `vitest.config.ts`
- Modify:
  - `package.json`
  - `tsconfig.app.json` (include `src`, `studio`, `tests`, `demo`, `scripts`; `jsx: react-jsx`; drop `vite/client` types only if unused)
  - `.gitignore` (add `.superpowers/brainstorm/*/state/`)
- Untrack: `git rm -r --cached .superpowers/brainstorm/*/state`

**Interfaces:**
- Produces, in `src/types.ts`, exactly:

```ts
export type BloomKind = 'tulip' | 'rose' | 'peony' | 'cosmos' | 'anemone' | 'daisy' | 'sweet pea' | 'hyacinth' | 'snapdragon'
export type GreenKind = 'fern' | 'eucalyptus' | 'olive' | 'sprig' | 'grass' | 'tendril'
export type FillerKind = "baby's breath" | "queen anne's lace" | 'larkspur' | 'buds'
export type Kind = BloomKind | GreenKind | FillerKind
export type Role = 'bloom' | 'greenery' | 'filler' | 'bed' | 'fleck' | 'leaf'
export type View = 'side' | 'three' | 'top' | 'one'
export type ArtMeta = {
  id: string                       // symbol id, e.g. 'bq-rose-three-2'
  kind: Kind | 'bed' | 'fleck' | 'leaf'
  role: Role
  view: View
  box: [number, number, number, number]   // x, y, w, h in symbol units; attach point is always (0,0)
  center: [number, number]         // visual centre of a head (used for tucked blooms)
  length?: number                  // drawn length, for greenery and whole-piece filler
  head?: boolean                   // filler drawn as a head on a planter stem (QA lace, baby's breath)
}
export type Library = { symbols: string; meta: ArtMeta[] }
export type Size = { width: number; height: number }
export type Corner = 'tl' | 'tr' | 'br' | 'bl'
export type SunDir = 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left' | 'top-left'
export type FlowerSpec = Kind | { kind: Kind; color?: string }
export type BloomOptions = {
  layout?: 'frame' | 'corners' | 'edge' | 'crescent'
  corners?: Corner[]
  edge?: 'top' | 'right' | 'bottom' | 'left'
  shape?: 'rect' | 'arch' | 'oval' | string
  flowers?: FlowerSpec[]
  palette?: string | string[]
  density?: number; wildness?: number; overlap?: number; reach?: number
  sun?: SunDir | { x: number; y: number }
  size?: number
  seed?: string
  grow?: boolean | 'visible'
}
export type Piece = {
  art: string            // symbol id
  role: Role
  kind: ArtMeta['kind']
  x: number; y: number   // base (attach) point, px, origin = element's top-left
  dir: number            // growth direction, degrees
  normals: number[]      // outward normals where it grows (1 on an edge, 2 at a corner)
  len: number            // stem length px; 0 = no planter stem
  rot: number            // rotation applied to the symbol, degrees
  scale: number
  mirror: boolean
  color?: string
  z: number
  delay: number          // seconds
  group: 'knot' | 'arm' | 'tail' | 'tuck' | 'wisp' | 'bed' | 'fleck' | 'stem-leaf'
  anchor: { s: number; lateral: number }   // outline distance + offset along the normal, for resize
}
```

- [ ] **Step 1: Remove the old app, move rng, untrack server state**

```bash
git mv src/lib/rng.ts src/rng.ts
git rm -r -q src/components src/App.tsx src/main.tsx src/lib src/bouquetier.css src/react.ts legacy-index.html VANILLA_TO_CONVERT.md TODO.md docs/todo-plan.md docs/how-flowers-are-generated.md index.html public/icons.svg
git rm -r -q --cached .superpowers/brainstorm/*/state
```

- [ ] **Step 2: Rewrite `package.json`**

Keep the name and `private: true`. Set the version to `0.2.0`, and the description to "Watercolour wildflower frames that grow around any box."

- **Exports:**
  - `.` → `./dist/index.js`, types `./dist/index.d.ts`
  - `./static` → `./dist/static.js`
  - `./react` → `./dist/react.js`
- **Dependencies:**
  - Remove `dependencies`.
  - Make `react` an optional peer: `peerDependenciesMeta.react.optional = true`. Drop `react-dom` from peers.
  - devDependencies: add `vitest`, `happy-dom`, `@playwright/test`, `tsx`. Keep `react` and `@types/react` (for `react.tsx` tests) and `@vitejs/plugin-react`.
- **Scripts:**
  - `test`: `vitest run`
  - `test:browser`: `playwright test`
  - `studio`: `vite --config studio/vite.config.ts`
  - `bake`: `tsx studio/bake.ts`
  - `build`: `vite build && tsc -p tsconfig.lib.json`
  - `build:demo`: `vite build --config vite.demo.config.ts`
  - `measure`: `tsx scripts/measure.ts`
  - `lint`: `oxlint`

Run `npm install` and `npx playwright install chromium firefox webkit`.

- [ ] **Step 3: Write the failing test** `tests/rng.test.ts`

```ts
import { rngFrom, freshSeed } from '../src/rng'
test('same seed, same sequence', () => {
  const a = rngFrom('meadow-417'), b = rngFrom('meadow-417')
  expect([a.r(), a.r(), a.range(2, 5)]).toEqual([b.r(), b.r(), b.range(2, 5)])
})
test('freshSeed is word-number', () => expect(freshSeed(() => 0.5)).toMatch(/^[a-z]+-\d{3}$/))
```

- [ ] **Step 4: Run it**

First create `vitest.config.ts`: environment `node`, with files under `tests/dom/**` starting with `// @vitest-environment happy-dom`, and `tests/browser/**` excluded.

Run `npx vitest run tests/rng.test.ts`. Expected: PASS. `rng.ts` moved unchanged, so this proves the test setup works.

- [ ] **Step 5: Create `src/types.ts` as above, and `src/index.ts`** exporting only the types for now.

Run `npx tsc -p tsconfig.app.json --noEmit`. Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: clear v1 app, keep rng, set up v2 skeleton and tests"
```

---

### Task 2: Prove recolouring and growth inside `<use>` (risk spike, kept as a test)

**Files:**
- Create:
  - `src/style.ts`
  - `tests/browser/use-recolour.spec.ts`
  - `tests/browser/fixtures/use.html` (built at test time from `style.ts`)
  - `playwright.config.ts` (projects: chromium, firefox, webkit)

**Interfaces:**
- Produces, in `src/style.ts`:
  - `export const TONE_CSS: string`
  - `export const GROW_CSS: string`
  - `export const STYLE_ID = 'bq-style'`
- `TONE_CSS` defines:
  - **Tone classes** (offsets as in spec §2):

    ```css
    .bq-l { fill: color-mix(in oklab, var(--bq-c), white 45%); }
    .bq-b { fill: var(--bq-c); }
    .bq-m { fill: color-mix(in oklab, var(--bq-c), #4a2634 18%); }
    .bq-d { fill: color-mix(in oklab, var(--bq-c), #4a2634 45%); }
    .bq-v { fill: color-mix(in oklab, var(--bq-c), white 72%); }
    ```

  - **Fixed fills** with overridable defaults. Each is `.bq-<name> { fill: var(--bq-<name>, <hex>) }`, for:
    - `leaf` #8a9a6c, `sage` #a3b08c, `dark` #5f6e48, `stem` #56603f
    - `euc` #9cb0a2, `eucl` #bccabd, `olive` #98a68a, `olived` #77866b
    - `wire` #6f7a5c, `vein` #76835a
    - `ink` #3a2430, `cream` #ffffff, `shade` #c4c7c0, `dew` #dfe6dc
  - **Strokes:** a matching `.bq-s-<name>` stroke class for every fixed name, used by stem lines.
  - **Paper gap:** `.bq-gap { stroke: var(--bq-paper, #fff); stroke-width: var(--bq-gap, .35px); stroke-linejoin: round }`.
- `GROW_CSS` defines:
  - `.bq-pop`: inside symbols. It grows from scale 0 at the symbol origin with `animation-delay: var(--d, 0s)` and `animation-fill-mode: backwards`, and only runs under an ancestor `.bq-grow`.
  - `.bq-stem`: `pathLength=1` stems drawn with a dash, under `.bq-grow`.
  - `.bq-wait`: pauses all animations (`animation-play-state: paused`) until growth starts.
  - `@media (prefers-reduced-motion: reduce)`: no animation at all.

- [ ] **Step 1: Write the failing test** `tests/browser/use-recolour.spec.ts`

The test builds a page from `TONE_CSS + GROW_CSS`. It has one `<symbol id="s"><g class="bq-pop"><rect class="bq-d" width="40" height="40"/></g></symbol>` and two uses:
- `<use href="#s" x="10" y="10" style="--bq-c:#d9879a;--d:0s"/>` inside `<g class="bq-grow">`
- `<use href="#s" x="60" y="10" style="--bq-c:#d9879a;--d:100s"/>` inside the same group

```ts
test('tone class recolours through <use>, per-use delay works', async ({ page }) => {
  await page.setContent(html); await page.waitForTimeout(1500)
  const png = PNG.sync.read(await page.screenshot())
  const px = (x: number, y: number) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)]
  // expected = color-mix(in oklab, #d9879a, #4a2634 45%) ≈ rgb(156,93,111); allow ±12 per channel
  expectClose(px(30, 30), [156, 93, 111], 12)
  expectClose(px(80, 30), [255, 255, 255], 2)   // still waiting: --d is 100s, so scale(0)
})
```

Add `pngjs` and `@types/pngjs` as dev dependencies. Compute the expected value once in Chromium with `getComputedStyle` on a plain element, and hard-code it in the test with a comment.

- [ ] **Step 2: Run it**

Run `npx playwright test tests/browser/use-recolour.spec.ts`. Expected: FAIL (no `style.ts` yet).

- [ ] **Step 3: Implement `src/style.ts`** with the exact class list above.

- [ ] **Step 4: Run it in all three engines**

Run `npx playwright test tests/browser/use-recolour.spec.ts`. Expected: 3 passed.

**If WebKit or Firefox fails, stop and switch to the spec's fallback:**
- Art keeps its tone classes.
- Each `<use>` sets five variables, `--bq-tl --bq-tb --bq-tm --bq-td --bq-tv`, computed by a ~20-line `tones(hex)` in `src/planter/render.ts`.
- The classes read `fill: var(--bq-td)`.

If the delay assertion fails, wrap each `<use>` in `<g class="bq-pop" style="--d">` (+1 element per piece), and note it in the spec's Risks section. Either way, the test is updated to prove whichever path is kept.

- [ ] **Step 5: Commit**

```bash
git add src/style.ts tests/browser playwright.config.ts package.json package-lock.json
git commit -m "feat: tone + growth stylesheet, proven through <use> in three engines"
```

---

### Task 3: Studio drawing primitives that paint with classes

**Files:**
- Create: `studio/draw/paint.ts`, `studio/draw/shapes.ts`, `tests/studio/shapes.test.ts`

**Interfaces:**
- Consumes: `Rng` from `src/rng.ts`.
- Produces, in `paint.ts`:
  - `type Tone = 'l'|'b'|'m'|'d'|'v'`
  - `type Fixed`: the 14 fixed names in Task 2
  - `f(n: number): string`: one decimal, with `-0` → `0`
  - `P(d: string, fill: Tone|Fixed, op?: number, tr?: string): string`: emits `<path d class="bq-…" fill-opacity transform>`
  - `PG(d, fill, tr?, op?)`: as `P`, with class `bq-gap` added
  - `G(tr: string, inner: string, cls?: string): string`
  - `line(d: string, w: number, stroke: Fixed, op?: number): string`: class `bq-s-…`, `fill="none"`
  - `dot(x, y, r, fill, op?)`
- Produces, in `shapes.ts`, the sketch's functions with the same behaviour, typed, as `rng`-first pure functions returning path `d` strings:
  - `smooth` (sketch :91), `petal` (:102), `crescent` (:120), `blob` (:126)
  - `curve` (cubic version, :136), returning `{ pt(t): [number, number]; ang(t): number; d: string; end: [number, number] }`
  - `at(p, deg, inner)` (:142)
  - `J`, `S` (:156–157), `spoon` (:163), `frag` (:204), `softStar` (:336)
  - `leaf(rng, len, fill: Fixed = 'leaf', wid = .2)` (:424)

- [ ] **Step 1: Write the failing tests**

```ts
test('smooth never overshoots the points it smooths', () => {
  const pts: [number, number][] = [[0,0],[10,-30],[20,0],[10,8]]
  const xs = coordsOf(smooth(pts))           // every number pair in the d string
  expect(Math.min(...xs.map(p=>p[0]))).toBeGreaterThanOrEqual(-0.5)
  expect(Math.max(...xs.map(p=>p[1]))).toBeLessThanOrEqual(8.5)
})
test('paint helpers emit classes, never colours', () => {
  const out = P('M0 0', 'd', .9) + PG('M0 0', 'l') + line('M0 0', 1, 'stem')
  expect(out).not.toMatch(/#[0-9a-f]{3,6}/i)
  expect(out).toContain('class="bq-d"'); expect(out).toContain('bq-gap'); expect(out).toContain('bq-s-stem')
})
test('same rng seed, same petal', () => expect(petal(rngFrom('a'), 20, 8)).toBe(petal(rngFrom('a'), 20, 8)))
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/studio/shapes.test.ts`. Expected: FAIL (modules missing).

- [ ] **Step 3: Port the primitives** from the sketch into `paint.ts` and `shapes.ts` with the signatures above. Keep the sketch's non-overshooting Catmull-Rom (handle factor 0.36).

- [ ] **Step 4: Run it**

Run `npx vitest run tests/studio/shapes.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add studio tests && git commit -m "feat(studio): drawing primitives that paint with tone classes"
```

---

### Task 4: Studio flowers

**Files:**
- Create: `studio/draw/flowers.ts`, `tests/studio/flowers.test.ts`

**Interfaces:**
- Consumes: Task 3.
- Produces:
  - `type Drawn = { svg: string }`. Art is drawn with its attach point at (0,0), and the head grows toward −y.
  - `FLOWER_DRAWERS: Record<BloomKind, { views: View[]; draw(rng: Rng, view: View): Drawn }>`
  - Views:
    - tulip: `['side','three']`
    - hyacinth, snapdragon: `['one']`
    - all others: `['side','three','top']`
  - Port from the sketch: tulip :168, rose :219 (+ roseSpiral :209), peony :273 (+ peonyDome :255), sweetPea :296, cosmos :318, faceFlower :382, anemone :390, daisy :406, hyacinth :342, snapdragon :364.
  - Each `tones(hex).x` becomes the tone token `'x'`.
  - Each `mix(...)` of a tone and a fixed colour becomes the nearer of the two tokens.
  - `STAMEN`/ink becomes `'ink'`, and paper-gap petals use `PG`.

- [ ] **Step 1: Write the failing tests**

```ts
const shapes = (s: string) => (s.match(/<(path|circle|ellipse)\b/g) ?? []).length
for (const [kind, d] of Object.entries(FLOWER_DRAWERS)) for (const view of d.views) {
  test(`${kind} ${view}: classes only, 7–16 shapes, deterministic`, () => {
    const a = d.draw(rngFrom(`${kind}-${view}-1`), view).svg
    expect(a).not.toMatch(/#[0-9a-f]{3,6}\b/i)
    expect(a).not.toMatch(/stroke="(?!none)/)          // no outlines on petals
    expect(shapes(a)).toBeGreaterThanOrEqual(7); expect(shapes(a)).toBeLessThanOrEqual(16)
    expect(a).toBe(d.draw(rngFrom(`${kind}-${view}-1`), view).svg)
  })
}
test('tulip is never drawn from above', () => expect(FLOWER_DRAWERS.tulip.views).not.toContain('top'))
```

If a sketch flower draws more than 16 shapes (some spikes might), reduce its count by reshaping, not by dropping tones. Exception: hyacinth and snapdragon may go up to 24, because they are spikes. Encode that exception in the test.

- [ ] **Step 2: Run it**

Run `npx vitest run tests/studio/flowers.test.ts`. Expected: FAIL.

- [ ] **Step 3: Port the 9 flowers** as specified.

- [ ] **Step 4: Run it**

Run `npx vitest run tests/studio/flowers.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add studio tests && git commit -m "feat(studio): port the nine sketch flowers to class-painted drawers"
```

---

### Task 5: Studio greenery, filler, leaf bed and flecks

**Files:**
- Create:
  - `studio/draw/greenery.ts`, `studio/draw/filler.ts`, `studio/draw/extras.ts`, `studio/draw/index.ts`
  - `tests/studio/greenery-filler.test.ts`

**Interfaces:**
- Consumes: Tasks 3–4.
- Produces:
  - **`GREEN_DRAWERS: Record<GreenKind, (rng, len: number) => Drawn>`**
    - Ports fern :425, eucalyptus :435, olive :447, sprig :457, grass :469, tendril :478.
    - Always curls toward +x (the planter mirrors it). This replaces the sketch's `out` argument with `out = 1`.
  - **`FILLER_DRAWERS`:**
    - Whole pieces: `larkspur(rng, len)` and `buds(rng, len)` (:529, :544), tinted with tone tokens.
    - Heads only: `queenAnnesHead(rng)` and `babysBreathHead(rng)`. These come from :514 and :500, without the stem. The head attaches at (0,0).
    - Queen Anne's lace head width: `W = rng.range(14, 19)`. So the umbel is 28–38 across.
    - Baby's breath: the sketch's branch structure with trunk length 0 and `L = 70 × rng.range(.32, .45)`.
    - White florets use `cream` with a `shade` shadow dot. A tinted floret uses `v` with `l`.
  - **`bed(rng, size: number)`:** :637, with ±45° fan.
  - **`fleck(rng)`:** three small soft blobs, tone `v`/`l`.
  - **`stemLeaf(rng)`:** one `leaf()`, used along bloom stems.
  - **`DRAWERS`:** a single registry in `index.ts`, mapping `kind → { role: Role, views: View[], lengths?: number[], head?: true, draw(rng, view, length?) }`.
    - Greenery, larkspur and buds have `lengths: [50, 80, 120]`.
    - `bed`, `fleck` and `leaf` are registered with roles `'bed'`, `'fleck'` and `'leaf'`.

- [ ] **Step 1: Write the failing tests**

```ts
test("queen anne's lace head is 28–38 units wide for any seed", () => {
  for (let i = 0; i < 40; i++) {
    const xs = coordsOf(queenAnnesHead(rngFrom('q' + i)).svg).map(p => p[0])
    const w = Math.max(...xs) - Math.min(...xs)
    expect(w).toBeGreaterThanOrEqual(26); expect(w).toBeLessThanOrEqual(42)   // florets add a little
  }
})
test("baby's breath spray fits in 70 units", () => { /* same, height ≤ 70 + 6 */ })
test('greenery curls toward +x', () => {
  for (const k of ['fern','eucalyptus','olive','sprig'] as const) {
    const pts = coordsOf(GREEN_DRAWERS[k](rngFrom(k), 120).svg)
    expect(pts.reduce((s, p) => s + p[0], 0) / pts.length).toBeGreaterThanOrEqual(0)
  }
})
test('every drawer paints with classes only', () => { /* loop DRAWERS, assert no hex */ })
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/studio/greenery-filler.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement as specified.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/studio`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add studio tests && git commit -m "feat(studio): greenery, filler heads, leaf bed, flecks; registry"
```

---

### Task 6: Studio preview, keepers, and the bake (with an early art-budget check)

**Files:**
- Create:
  - `studio/vite.config.ts`, `studio/index.html`, `studio/studio.ts`
  - `studio/keep.json`, `studio/bake.ts`
  - `src/art/library.ts` (generated)
  - `tests/studio/bake.test.ts`

**Interfaces:**
- Consumes: `DRAWERS`, `TONE_CSS`, `GROW_CSS`.
- **`keep.json`:** `{ "keep": [ { "kind": "rose", "view": "three", "seed": "rose-three-4", "length": 80? } ] }`.
- **Initial `keep.json`:**
  - 3 seeds per kind × view (× each greenery length), named `<kind>-<view>-<n>`
  - plus 3 `bed`, 3 `fleck` and 2 `leaf`
  - It gets curated later in the studio.
- **`bake.ts`:**
  - Draws each keeper.
  - Wraps it as `<symbol id="bq-<slug>-<view>-<n>" overflow="visible"><g class="bq-pop">…</g></symbol>`, where slug is the kind lowercased with spaces and apostrophes → `-`, apostrophe dropped.
  - Measures `box` and `center` with Playwright Chromium (`getBBox()` on a `<use>` of each symbol).
  - Writes `src/art/library.ts`:

    ```ts
    // generated by npm run bake — do not edit
    import type { Library } from '../types'
    export const library: Library = { symbols: `…`, meta: [ … ] }
    ```

- **Studio page:**
  - A grid of every kind × view × 6 seeds, rendered with the real `TONE_CSS` and a colour picker for `--bq-c`.
  - A "reroll" button.
  - A keep checkbox on each card. It POSTs the updated list to `/keep`; a Vite plugin in `studio/vite.config.ts` writes `keep.json`.
  - A "bake" note telling you to run `npm run bake`.

- [ ] **Step 1: Write the failing test** `tests/studio/bake.test.ts`

```ts
test('library matches keep.json, ids unique, attach at origin', async () => {
  const { library } = await import('../../src/art/library')
  const keep = JSON.parse(readFileSync('studio/keep.json', 'utf8')).keep
  expect(library.meta).toHaveLength(keep.length)
  expect(new Set(library.meta.map(m => m.id)).size).toBe(keep.length)
  expect(library.symbols.match(/<symbol /g)).toHaveLength(keep.length)
  expect(library.symbols).not.toMatch(/#[0-9a-f]{6}\b/i)
})
test('art library is within 80 KB gzipped', () => {
  expect(gzipSync(readFileSync('src/art/library.ts')).length).toBeLessThanOrEqual(80 * 1024)
})
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/studio/bake.test.ts`. Expected: FAIL (no library).

- [ ] **Step 3: Implement the studio page, the `/keep` plugin, the initial `keep.json` and `bake.ts`.**

Then run `npm run bake` twice and check `git diff --stat src/art/library.ts`. Expected: no change on the second run (the bake is deterministic).

- [ ] **Step 4: Run it**

Run `npx vitest run tests/studio/bake.test.ts`. Expected: PASS.

If the budget fails, apply the spec's levers in order:
1. Integer coordinates (`f()` rounds to whole numbers inside symbols).
2. Fewer points per petal.
3. Fewer variants.

Report the measured size in the commit message.

- [ ] **Step 5: Look at it**

Run `npm run studio` and open the printed URL. Every card should look like the sketch's specimens, recoloured by the picker. Screenshot the grid with Playwright to `studio/preview.png` (not committed).

- [ ] **Step 6: Commit**

```bash
git add studio src/art tests && git commit -m "feat(studio): preview + keepers + deterministic bake (art: NN KB gz)"
```

---

### Task 7: Outline: shapes you can walk along

**Files:**
- Create: `src/planter/outline.ts`, `tests/planter/outline.test.ts`

**Interfaces:**
- Produces:

```ts
export type OutlinePoint = { x: number; y: number; normal: number; along: number }   // degrees
export type Outline = {
  length: number
  at(s: number): OutlinePoint            // s wraps modulo length; clockwise from top-left
  corners: { s: number; x: number; y: number; normals: number[]; name?: Corner }[]
  outside(x: number, y: number): number  // distance outside the shape, 0 if inside
  project(x: number, y: number): { s: number; x: number; y: number }
  d: string                              // SVG path of the shape
  insetD(px: number): string             // path of the shape inset by px (for the clip); rect → `M${px} ${px}H${w-px}V${h-px}H${px}Z`
}
export function outlineFor(shape: BloomOptions['shape'], size: Size): Outline
```

- **Corners per shape:**
  - `rect`: the four corners, named `tl tr br bl`, with two normals each.
  - `arch`: the bottom corners, plus two points where the arch meets the straight sides (named `tl`/`tr`). The arch is a semicircle of radius `width/2` on top of the rectangle.
  - `oval`: the four points at ±45° and ±135°, with one normal each.
- **Custom path string:**
  - Supports `M L H V C S Q T Z`, absolute and relative.
  - Fit to the box by its bounding box, and flattened to a polyline at 2px steps.
  - `insetD` scales it about its centre so that each side moves in by `px`.
  - Corners are the 4 polyline points nearest the box corners.
  - An `A` command logs one warning and falls back to `rect`.

- [ ] **Step 1: Write the failing tests**

```ts
const r = outlineFor('rect', { width: 800, height: 500 })
test('rect length and corners', () => {
  expect(r.length).toBeCloseTo(2600)
  expect(r.corners.map(c => c.name)).toEqual(['tl','tr','br','bl'])
  expect(r.corners[2].normals.sort()).toEqual([0, 90])
})
test('walking the top edge points up and along +x', () => expect(r.at(100)).toMatchObject({ x: 100, y: 0, normal: -90, along: 0 }))
test('outside distance', () => { expect(r.outside(400, 250)).toBe(0); expect(r.outside(-30, -40)).toBeCloseTo(50) })
test('oval outline is ~ its perimeter', () => expect(outlineFor('oval', { width: 200, height: 100 }).length).toBeGreaterThan(480))
test('custom path with an arc falls back to rect', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(outlineFor('M0 0 A10 10 0 0 1 20 0Z', { width: 100, height: 50 }).length).toBeCloseTo(300)
  expect(warn).toHaveBeenCalledOnce()
})
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/outline.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `outlineFor`.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter/outline.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): walkable outlines for rect, arch, oval and paths"
```

---

### Task 8: Options, palettes and the flowers list

**Files:**
- Create: `src/planter/options.ts`, `tests/planter/options.test.ts`

**Interfaces:**
- Consumes: `ArtMeta[]` (which kinds exist in the library).
- Produces:

```ts
export type Resolved = Required<Omit<BloomOptions, 'sun' | 'flowers' | 'palette' | 'corners' | 'edge'>> & {
  sun?: BloomOptions['sun']; corners: Corner[]; edge: 'top'|'right'|'bottom'|'left'
  palette: string[]
  mix: { blooms: { kind: BloomKind; color?: string }[]; greens: GreenKind[]; fillers: { kind: FillerKind; color?: string }[] }
}
export const PALETTES: Record<'meadow' | 'blush' | 'dusk' | 'sorbet', string[]>
export function resolveOptions(o: BloomOptions | undefined, meta: ArtMeta[]): Resolved
```

- **Palettes:** start from the sketch's `SETS` (:586). Name them `meadow`, `blush`, `dusk` and `sorbet`, in that order.
- **`palette`:** a name, or an array of colours used as given. An unknown name warns and uses `meadow`.
- **Defaults and clamping:**
  - Defaults are as in Global Constraints. `corners` defaults to `['tl','br']` and `edge` to `'bottom'`. A missing `seed` gets `freshSeed()`.
  - `density` and `wildness` are clamped to 0–1, `overlap` and `reach` to ≥ 0, and `size` to 0.25–4.
- **Mix rules (spec §3):**
  - With no `flowers`: all available blooms except the spikes get weight 1 and the spikes 0.5, plus all greens and fillers.
  - If `flowers` lists only blooms: greens and fillers are added.
  - If it includes any green or filler kind: the list is taken as complete.
- **Unknown or unavailable kinds:** skipped with exactly one `console.warn` per call, listing them. If nothing usable is left, fall back to the default mix.

- [ ] **Step 1: Write the failing tests**

```ts
test('defaults', () => expect(resolveOptions({}, META)).toMatchObject({ layout: 'frame', shape: 'rect', density: .5, wildness: .4, overlap: 20, reach: 110, size: 1, grow: 'visible' }))
test('only blooms listed → greenery and filler added', () => {
  const m = resolveOptions({ flowers: ['rose', { kind: 'tulip', color: '#d98a7a' }] }, META).mix
  expect(m.blooms.map(b => b.kind)).toEqual(['rose', 'tulip']); expect(m.greens.length).toBeGreaterThan(0)
})
test('list with greenery is complete', () => expect(resolveOptions({ flowers: ['rose', 'fern'] }, META).mix.fillers).toEqual([]))
test('unknown and unbaked kinds are skipped with one warning', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const m = resolveOptions({ flowers: ['rose', 'orchid' as never] }, META.filter(x => x.kind !== 'rose')).mix
  expect(m.blooms.length).toBeGreaterThan(0)          // fell back to the default mix
  expect(warn).toHaveBeenCalledTimes(1)
})
test('clamps', () => expect(resolveOptions({ density: 3, overlap: -5 }, META)).toMatchObject({ density: 1, overlap: 0 }))
```

`META` is `tests/fixtures/meta.ts`: a hand-written `ArtMeta[]` with 2 variants for every kind × view, plus bed, fleck and leaf. It gives plausible boxes: bloom heads ~50×50, greenery lengths 50/80/120, and a QA lace head 34 wide. Later planter tests reuse it.

- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/options.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter/options.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): options, palettes, flowers list rules"
```

---

### Task 9: Directions: habit, out-of-the-box, sun

**Files:**
- Create: `src/planter/directions.ts`, `tests/planter/directions.test.ts`

**Interfaces:**
- Produces:

```ts
export const turnTo: (from: number, to: number) => number          // signed shortest turn, (-180, 180]
export const MIN_OUT: Record<'greenery' | 'filler' | 'bloom', number>   // { greenery: 15, filler: 10, bloom: 0 }
export const DRAPERS: ReadonlySet<string>    // tendril, buds, eucalyptus, olive, sweet pea, baby's breath
export function habit(rng: Rng, role: Role, kind: string, normal: number, normals: number[]): number
export function clampOut(dir: number, normals: number[], min: number): number
export function outBy(dir: number, normals: number[]): number   // max over normals of 90 - |turnTo(n, dir)|
export function faceSun(rng: Rng, rot: number, sunAngle: number | undefined): number
export function sunAngleAt(sun: Resolved['sun'], x: number, y: number, size: Size): number | undefined
export function curlsRight(dir: number, normals: number[]): boolean   // greenery mirrors so it curls away from the box
```

- **`habit`:** port `natural()` (sketch :614) with `sd = -90`. Drapers hang with the sketch's probabilities. The pull toward the edge normal is: blooms .28–.70, filler .35–.70, greenery .55–.85.
- **`faceSun`:** port :605, so it turns 25–50% of the way, ±14°, clamped to ±40°. With `sunAngle` undefined it returns `rot` unchanged.
- **`sunAngleAt`:** a point sun is given in fractions of the box (`{x:1.2, y:-.3}`), so convert it with `size`.

- [ ] **Step 1: Write the failing tests**

```ts
test('clampOut never leaves a direction pointing into the box', () => {
  for (let d = -180; d < 180; d += 3) for (const normals of [[-90], [0], [90], [180], [-90, 0], [0, 90]])
    expect(outBy(clampOut(d, normals, 15), normals)).toBeGreaterThanOrEqual(15 - 1e-9)
})
test('clampOut leaves allowed directions alone', () => expect(clampOut(-80, [-90], 15)).toBe(-80))
test('no sun, no turn', () => expect(faceSun(rngFrom('x'), 30, undefined)).toBe(30))
test('sun turns at most 40°', () => {
  const rng = rngFrom('s'); for (let i = 0; i < 200; i++) expect(Math.abs(faceSun(rng, 0, 180) - 0)).toBeLessThanOrEqual(40)
})
test('on a right-side edge, greenery climbs: mostly upward, leaning out', () => {
  const rng = rngFrom('g'); const dirs = Array.from({ length: 200 }, () => habit(rng, 'greenery', 'fern', 0, [0]))
  const up = dirs.filter(d => d < -20 && d > -90 - 1e-9).length
  expect(up / dirs.length).toBeGreaterThan(.6)
})
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/directions.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement as specified.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter/directions.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): growth habit, out-of-box clamp, loose sun facing"
```

---

### Task 10: The garland

**Files:**
- Create: `src/planter/garland.ts`, `tests/planter/garland.test.ts`

**Interfaces:**
- Consumes: `Outline` (Task 7), `Resolved` (Task 8), directions (Task 9), `ArtMeta[]`.
- Produces:

```ts
export type GarlandSpec = { corner: number /* outline s */; normals: number[]; arms: { dir: 1 | -1; length: number }[]; t0: number; knot: number /* knot size multiplier, 1 = normal */ }
export function garland(rng: Rng, spec: GarlandSpec, outline: Outline, o: Resolved, meta: ArtMeta[], size: Size): Piece[]
export const TUCK_KINDS: ReadonlySet<BloomKind>   // rose, peony, cosmos, anemone, sweet pea, daisy
export const KNOT_KINDS: ReadonlySet<BloomKind>   // rose, peony, cosmos, anemone, sweet pea
```

Port `garland()` from the sketch (:646–741), generalised to walk the outline: an arm at distance `s` uses `outline.at(corner + dir·s)`. Keep the sketch's numbers.

- **Knot:** `3 + round(3·density)` blooms, multiplied by `spec.knot`, drawn from `KNOT_KINDS`. Plus `4 + round(4·density)` greenery and 5 bed clusters.
- **Arm steps:** each step advances `(40 − 22·density) × (.75 + .5·sf) × U(.8, 1.15)`, where `sf = 1 − .55u`.
- **Bloom chance:** `.5(1−u) + .18`.
- **Each step places:**
  - one bloom or filler
  - 1–2 greenery pieces
  - leaf bed every 11–16 px to `length + 20`
- **Tails:** 2 trailing pieces at each arm end.
- **Tucks:** in the knot and along the arms, as in the sketch.
- **Wisps:** `round(8·wildness)` wisps, each starting at a random home with `u < .6`.
- **Rules added beyond the sketch:**
  - **On the box:** after a direction is chosen, every piece with a stem is projected onto the outline. Its base is set to `project()` + normal × `clamp(lateral, −overlap, 3)`, so `outline.outside(base) ≤ 3`. Any piece whose base still ends up outside > 5 gets a tucked bloom (scale .55) at its base.
  - **Reach:** `len *= o.reach/110 × o.size`.
    - When `out > .15`, cap `len` at `(reach − head)/out`. Here `out = max cos(dir − n)`, and `head` is 26·scale for blooms and 6 otherwise.
    - Always cap `len` at `1.25·reach`.
    - Wisps obey the same caps.
  - **Greenery and whole-piece filler:**
    - Pick the variant whose `meta.length` is the largest ≤ `len/size` (else the shortest).
    - Set `scale = size × clamp(len/(length·size), .8, 1.15)`.
    - Set `mirror = !curlsRight(dir, normals)`.
  - **Filler heads (QA lace, baby's breath):**
    - `len` is a planter stem.
    - The head's `scale` is always `size`, regardless of len, reach, wildness or density.
  - **Bloom views:**
    - spikes → `'one'`
    - `len < 20` → 60% `'top'`, else `'three'`
    - otherwise side : three = 1 : 2
    - tulip never `'top'` (re-pick `'three'`)
  - **Rotation:** `rot = dir + 90` (tangent at the stem end, for a stem). For side and three-quarter heads, then apply `faceSun`. A top-view head's rot is ±30° random.
  - **Stem leaf:** when `len > 30`, 70% chance of a `stem-leaf` piece partway along the stem.
  - **Fleck:** a 50% chance of one `fleck` piece near each bloom head.
  - **Anchor:** every piece stores `anchor: { s, lateral }` from its base projection.
  - **Variants:** chosen with `rng.pick` among the meta entries for that kind + view.

- [ ] **Step 1: Write the failing tests**

All of these run over `for (const seed of ['a','b','c'])` and `for (const dials of [{}, { density: 1, wildness: 1, reach: 220, overlap: 40 }])`, using `plantOne(seed, dials)`. That's a test helper: one rect outline 800×500, a `br` corner spec with arms 250/150, and the `META` fixture.

```ts
test('every stem starts on the box', () => {
  for (const p of pieces.filter(p => p.len > 0)) expect(outline.outside(p.x, p.y)).toBeLessThanOrEqual(3 + 1e-6)
})
test('nothing points into the box', () => {
  for (const p of pieces.filter(p => p.role !== 'bed' && p.role !== 'fleck' && p.group !== 'tuck'))
    expect(outBy(p.dir, p.normals)).toBeGreaterThanOrEqual(((MIN_OUT as Record<string, number>)[p.role] ?? 0) - 1e-6)
})
test('tips stay within reach', () => {
  for (const p of pieces.filter(p => p.len > 0)) {
    const tx = p.x + Math.cos(p.dir * D) * p.len, ty = p.y + Math.sin(p.dir * D) * p.len
    expect(outline.outside(tx, ty)).toBeLessThanOrEqual(1.25 * o.reach + 1)
  }
})
test("filler heads don't grow with the dials", () => {
  for (const p of pieces.filter(p => p.kind === "queen anne's lace" || p.kind === "baby's breath")) expect(p.scale).toBe(o.size)
})
test('tucks are stemless heads of the tuck kinds; knots never hold tulips', () => {
  for (const p of pieces.filter(p => p.group === 'tuck')) { expect(TUCK_KINDS.has(p.kind as BloomKind)).toBe(true); expect(p.len).toBe(0) }
  expect(pieces.some(p => p.group === 'knot' && p.kind === 'tulip')).toBe(false)
})
test('deterministic', () => expect(plantOne('a', {})).toEqual(plantOne('a', {})))
test('denser means more', () => expect(plantOne('a', { density: 1 }).length).toBeGreaterThan(plantOne('a', { density: 0 }).length))
test('the sun only turns side and three-quarter heads', () => {
  const a = plantOne('a', {}), b = plantOne('a', { sun: 'right' })
  expect(b.map(p => [p.x, p.y, p.dir, p.len])).toEqual(a.map(p => [p.x, p.y, p.dir, p.len]))
  b.forEach((p, i) => { if (!/-(side|three)-/.test(p.art)) expect(p.rot).toBe(a[i].rot); else expect(Math.abs(p.rot - a[i].rot)).toBeLessThanOrEqual(40 + 1e-6) })
})
```

For the sun test to hold, `faceSun` must take its randomness from a **separate** rng (`rngFrom(seed + ':sun')`), so turning the sun on doesn't shift the main sequence. Note this in the code.

- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/garland.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `garland`** as specified.

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter/garland.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): garland with knots, arms, tucks, wisps, reach and on-box stems"
```

---

### Task 11: Layouts and `plant()`

**Files:**
- Create: `src/planter/layouts.ts`, `src/planter/plant.ts`, `tests/planter/plant.test.ts`

**Interfaces:**
- Consumes: Tasks 7–10.
- Produces:

```ts
export function layoutSpecs(o: Resolved, outline: Outline): GarlandSpec[]
export type Garden = { pieces: Piece[]; outline: Outline; options: Resolved; size: Size }
export function plant(options: BloomOptions | undefined, size: Size, meta: ArtMeta[]): Garden
```

- **frame:**
  - Every corner gets a garland.
  - Arms run both ways, each with length `edge/2 × (.55 + .45·density)`.
  - `t0`: `bl` 0, `br` .15, `tr` 1.3, `tl` 1.45. On shapes with no `bl`/`br`, the lowest corners come first.
- **corners:**
  - Garlands at `o.corners`, arms along both edges, each `edge × (.25 + .3·density)`.
  - The first-listed corner gets `knot: 1.3` and arms ×1.4, as in the sketch's heavy corner wrap. The rest get `knot: .8`.
  - `t0` steps by .7 per corner.
- **edge:**
  - One garland at the midpoint of `o.edge`, with `knot: .6`.
  - Two arms of half the edge each.
  - Normals are that edge's normal.
- **crescent:**
  - Plant one garland at the left side's midpoint, with arms up and down of `side/2 × (.6 + .4·density)`. The arms are free to turn the corners.
  - Mirror every piece across the vertical centre line (`x → width − x`, `dir → 180 − dir`, `rot → −rot`, `mirror` flipped, normals mirrored).
- **Delays:** each piece's `delay = t0 + 1.5 × (its distance along its arm / arm length)` plus the sketch's small jitter. So growth climbs from the starting corners.
- **Seed:** `plant()` resolves options, builds the outline, seeds `rngFrom(o.seed)`, concatenates the garlands, and sorts by `z`.

- [ ] **Step 1: Write the failing tests**

```ts
test('frame grows from the bottom up', () => {
  const g = plant({ seed: 'f' }, { width: 800, height: 500 }, META)
  const early = g.pieces.filter(p => p.delay < .5)
  expect(early.every(p => p.y > 250)).toBe(true)
})
test('corners layout only plants near the chosen corners', () => {
  const g = plant({ seed: 'c', layout: 'corners', corners: ['tr'] }, { width: 800, height: 500 }, META)
  expect(g.pieces.every(p => p.x > 300 || p.y < 200)).toBe(true)
})
test('edge layout stays on its edge', () => {
  const g = plant({ seed: 'e', layout: 'edge', edge: 'bottom' }, { width: 800, height: 500 }, META)
  expect(g.pieces.every(p => p.y > 400)).toBe(true)
})
test('crescent is mirrored', () => {
  const g = plant({ seed: 'm', layout: 'crescent' }, { width: 800, height: 500 }, META)
  const left = g.pieces.filter(p => p.x < 400).length, right = g.pieces.filter(p => p.x > 400).length
  expect(left).toBe(right)
})
test('plant is fast', () => {
  const t = performance.now(); for (let i = 0; i < 20; i++) plant({ seed: 'p' + i }, { width: 800, height: 500 }, META)
  expect((performance.now() - t) / 20).toBeLessThan(10)
})
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/plant.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): frame, corners, edge and crescent layouts"
```

---

### Task 12: Render a garden to SVG markup

**Files:**
- Create: `src/planter/render.ts`, `tests/planter/render.test.ts`

**Interfaces:**
- Consumes: `Garden`, `ArtMeta[]`.
- Produces:

```ts
export type RenderOpts = { id: string; animate: boolean }
export function renderGarden(g: Garden, meta: ArtMeta[], r: RenderOpts): { defs: string; body: string }
export function stemPath(p: Piece, rng: Rng): string   // the sketch's bowed quadratic (render :683ff)
```

- **`defs`:** `<clipPath id="${id}-clip"><path clip-rule="evenodd" d="<huge rect> ${outline.insetD(inset)}"/></clipPath>`, where `inset = min(overlap, 0.45 × min(width, height))`.
- **`body`:**
  - One `<g clip-path="url(#${id}-clip)" class="${animate ? 'bq-grow' : ''}">`.
  - Inside it, in order: back greenery (`z < 1`), stems, bed, then everything else.
- **Stems:** `<path class="bq-stem bq-s-stem" pathLength="1" d stroke-width=".9" fill="none" style="--d:${delay}s"/>`.
- **Each other piece:** `<use href="#${art}" transform="translate(x y) rotate(rot) scale(±scale, scale)" style="--bq-c:${color};--d:${delay}s"/>`.
  - Tucked heads are translated so that `meta.center` lands on the base.
  - Bloom heads sit at the stem's end point.
  - Greenery and filler heads use `stemPath`'s end tangent.
- **Stem randomness:** stem shape uses its own rng (`rngFrom(seed + ':stems')`), so it is deterministic.
- **Unused uses:** with `animate: false`, there is no `bq-grow` class and no `style --d`.

- [ ] **Step 1: Write the failing tests**

```ts
const g = plant({ seed: 'r' }, { width: 800, height: 500 }, META)
const { defs, body } = renderGarden(g, META, { id: 'bq1', animate: true })
test('a full frame stays under 400 elements', () => expect((body.match(/<(path|use|g)\b/g) ?? []).length).toBeLessThanOrEqual(400))
test('clip keeps content clear, inset by overlap', () => { expect(defs).toContain('id="bq1-clip"'); expect(defs).toContain('M20 20') })
test('tiny box, huge overlap: valid numbers, clamped inset', () => {
  const t = renderGarden(plant({ seed: 't', overlap: 200 }, { width: 120, height: 60 }, META), META, { id: 'bq2', animate: false })
  expect(t.defs + t.body).not.toMatch(/NaN|Infinity/)
  expect(t.body).not.toContain('bq-grow')
})
test('no per-plant path data except stems', () => {
  for (const tag of body.match(/<path\b[^>]*>/g) ?? []) expect(tag).toContain('bq-stem')
})
```


- [ ] **Step 2: Run it**

Run `npx vitest run tests/planter/render.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.** If the element budget fails, lower it in this order:
  1. Drop flecks.
  2. Leaf-bed spacing 11–16 → 14–20.
  3. Stem leaves to 40%.

- [ ] **Step 4: Run it**

Run `npx vitest run tests/planter/render.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planter tests && git commit -m "feat(planter): render gardens as stems + <use> under an overlap clip"
```

---

### Task 13: `bloom(el, options)`

**Files:**
- Create: `src/bloom.ts`, `tests/dom/bloom.test.ts`
- Modify: `src/index.ts` (export `bloom`, `PALETTES`, types)

**Interfaces:**
- Consumes: `plant`, `renderGarden`, `TONE_CSS`/`GROW_CSS`/`STYLE_ID`, and `import('./art/library')`.
- Produces:

```ts
export type BloomHandle = { regrow(): void; update(options: BloomOptions): void; destroy(): void }
export function bloom(el: HTMLElement, options?: BloomOptions): BloomHandle
export function __setLibraryLoader(load: () => Promise<{ library: Library }>): void   // tests only
```

- **Once per page:**
  - The art is loaded with `import('./art/library')` and memoised.
  - The `<style id="bq-style">` and one hidden `<svg id="bq-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">` holding `library.symbols` are injected exactly once.
- **Per frame:**
  - Ids are `bq` + a counter.
  - One `<svg>` is appended to `el` with these styles: `position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none`, plus `aria-hidden="true"` and the `viewBox` of the element's size.
  - If `getComputedStyle(el).position === 'static'`, set `el.style.position = 'relative'`.
- **Size:** measured with `el.getBoundingClientRect()`.
  - If width or height is 0, nothing is planted. The `ResizeObserver` plants on the first non-zero size.
- **Grow:**
  - `true`: the `.bq-grow` class is set at mount.
  - `'visible'`: the svg starts with `.bq-grow.bq-wait`. An `IntersectionObserver` with threshold 0.1 removes `bq-wait` once the frame is visible, then disconnects.
  - `false`: no `bq-grow`.
- **Resize:**
  - The `ResizeObserver` re-places pieces from their anchors (`outline.at(s)` + normal × lateral) without re-randomising and without animation.
  - If the outline length changes by more than 40% from the planted one, it re-plants with the same seed.
- **Handle methods:**
  - `regrow()`: re-renders with `animate: true` and the same seed.
  - `update(o)`: merges the options and re-plants. If the art isn't loaded yet, only the latest update is applied once it loads.
  - `destroy()`: disconnects the observers and removes the frame's svg. The sprite and style stay. If it runs before the art loads, nothing is ever mounted.

- [ ] **Step 1: Write the failing tests** (`// @vitest-environment happy-dom`)

Stub `ResizeObserver` and `IntersectionObserver` with controllable fakes, and stub `getBoundingClientRect`. Use `__setLibraryLoader` to supply `{ library: { symbols: '<symbol id="bq-rose-top-1"></symbol>…', meta: META } }`.

```ts
test('mounts one aria-hidden svg and one sprite for two frames', async () => {
  const a = box(800, 500), b = box(400, 300); bloom(a, { seed: 'x' }); bloom(b, { seed: 'y' }); await flush()
  expect(document.querySelectorAll('#bq-sprite')).toHaveLength(1)
  expect(a.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
  const ids = [...document.querySelectorAll('clipPath')].map(c => c.id); expect(new Set(ids).size).toBe(ids.length)
})
test('static element becomes relative; other positions untouched', async () => { /* static → relative; absolute stays absolute */ })
test('zero-size element plants when it gets a size', async () => {
  const el = box(0, 0); bloom(el, { seed: 'z' }); await flush(); expect(el.querySelector('use')).toBeNull()
  resize(el, 600, 400); expect(el.querySelectorAll('use').length).toBeGreaterThan(0)
})
test('destroy before the art loads mounts nothing', async () => {
  const el = box(800, 500); const h = bloom(el, { seed: 'd' }); h.destroy(); await flush()
  expect(el.querySelector('svg')).toBeNull()
})
test('update before load: last one wins', async () => { /* update({density:0}) then update({density:1}); count matches plant(density 1) */ })
test("grow 'visible' waits for intersection", async () => { /* svg has bq-wait until fake IO fires isIntersecting */ })
test('small resize re-places without re-planting', async () => { /* same number of <use>, same hrefs, new transforms */ })
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/dom/bloom.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `bloom`.**

- [ ] **Step 4: Run it**

Run `npx vitest run tests/dom`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: bloom() mounts, grows, resizes and tears down frames"
```

---

### Task 14: `toSVG()` and `<Bloom>`

**Files:**
- Create:
  - `src/static.ts`, `src/react.tsx`
  - `tests/static.test.ts`, `tests/dom/react.test.tsx`

**Interfaces:**
- Produces:

```ts
// src/static.ts — imports ./art/library statically (separate entry, so bloom() stays lazy)
export function toSVG(options: BloomOptions | undefined, size: Size, opts?: { animate?: boolean }): string
// src/react.tsx
export function Bloom(props: BloomOptions & { as?: keyof JSX.IntrinsicElements; className?: string; style?: React.CSSProperties; children?: React.ReactNode }): JSX.Element
```

- **`toSVG`:**
  - Returns a standalone `<svg xmlns viewBox="0 0 w h" overflow="visible">`.
  - It contains `<style>` with `TONE_CSS` (and `GROW_CSS` only if `animate`), `<defs>` with **only the symbols used** plus the clip, and the body.
  - `animate` defaults to `false`.
- **`<Bloom>`:**
  - Renders `as` (default `div`) with its children.
  - Calls `bloom(ref, options)` in `useEffect` and `destroy` on cleanup.
  - Calls `update()` when the serialised options change.

- [ ] **Step 1: Write the failing tests**

```ts
test('toSVG is standalone and carries only used symbols', () => {
  const s = toSVG({ seed: 'st' }, { width: 800, height: 500 })
  expect(s.startsWith('<svg')).toBe(true); expect(s).toContain('.bq-b')
  const used = new Set([...s.matchAll(/href="#([^"]+)"/g)].map(m => m[1]))
  const defined = new Set([...s.matchAll(/<symbol id="([^"]+)"/g)].map(m => m[1]))
  expect(defined).toEqual(used); expect(s).not.toContain('bq-grow')
})
test('Bloom mounts a frame and cleans up', async () => { /* render(<Bloom seed="r"><p>hi</p></Bloom>), flush, expect svg; unmount, expect none */ })
```

- [ ] **Step 2: Run it**

Run `npx vitest run tests/static.test.ts tests/dom/react.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement both.**

- [ ] **Step 4: Run it**

Run `npx vitest run`. Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: toSVG static export and <Bloom> React wrapper"
```

---

### Task 15: Build, demo, budgets, README

**Files:**
- Create:
  - `vite.config.ts` (rewritten: library mode)
  - `tsconfig.lib.json`
  - `vite.demo.config.ts`
  - `demo/index.html`, `demo/main.ts`
  - `scripts/measure.ts`
  - `tests/browser/demo.spec.ts`
- Modify:
  - `.github/workflows/deploy.yml` (`npm run build:demo`, upload `dist-demo`)
  - `README.md`

**Interfaces:**
- **Library build:**
  - Entries `src/index.ts`, `src/static.ts` and `src/react.tsx` → `dist/`, ESM only.
  - `react` and `react/jsx-runtime` are external.
  - The art library becomes its own chunk, through the dynamic import.
  - `tsconfig.lib.json` emits declarations only, to `dist/`.
- **Demo:**
  - One page with four cards (frame, corners, edge, crescent).
  - Each card has sliders for density, wildness, reach and overlap, a sun select (none + 8 directions), and a "regrow" button.
  - Built with `base: '/bouquetier/'` to `dist-demo/`.
- **`scripts/measure.ts`:**
  - Builds if `dist/` is missing.
  - Prints four rows: gz size of `dist/index.js` + its non-art chunks, gz size of the art chunk, the element count of `toSVG(800×500, density .5)`, and the median `plant()` time over 50 runs.
  - Exits with code 1 if any budget is exceeded.

- [ ] **Step 1: Write the failing browser test** `tests/browser/demo.spec.ts`

Serve with `vite preview --config vite.demo.config.ts`, using the Playwright `webServer` setting.

```ts
test('demo frames grow and never cover their content', async ({ page }) => {
  await page.goto('/bouquetier/'); await page.waitForTimeout(3000)
  for (const card of await page.locator('.card').all()) {
    expect(await card.locator('svg use').count()).toBeGreaterThan(20)
    // the centre of the content is not covered: elementFromPoint at the card's centre is the content, not an svg child
    const hit = await card.evaluate(c => { const r = c.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('svg') })
    expect(hit).toBeNull()
  }
})
```

- [ ] **Step 2: Run it**

Run `npx playwright test tests/browser/demo.spec.ts`. Expected: FAIL (no demo).

- [ ] **Step 3: Implement** the configs, the demo, `measure.ts`, the workflow change and the README.

The README covers:
- install
- `bloom()` with the full options table, copied from spec §3
- `toSVG`
- `<Bloom>`
- recolouring variables (`--bq-paper`, `--bq-gap`, `--bq-leaf`, …)
- reduced motion
- the studio → bake workflow

- [ ] **Step 4: Verify everything**

Run `npm run build && npm run measure && npx vitest run && npx playwright test`.

Expected:
- the build succeeds
- `measure` prints all four rows within budget and exits 0
- every test passes in all three engines

- [ ] **Step 5: Look at it**

Run `npm run build:demo && npx vite preview --config vite.demo.config.ts`. Then screenshot each card with Playwright, at default dials and at max dials.

Compare against the sketch's garden:
- soft shapes
- a garland that hugs the box
- no bare stem bases
- no greenery pointing inward
- Queen Anne's lace in proportion

Note any visual gaps in the PR description rather than tuning blind.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: library build, demo page, budget measurement, README"
```
