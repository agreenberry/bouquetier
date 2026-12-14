# Greens, Greenery Ratio, No Sun Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the `sun`, add a `greens` option (named sets or one custom colour) and a `greenery` 0–1 ratio dial, and expose both plus a custom flower palette in the demo.

**Architecture:**
- **Greens are set in CSS.** Each green token rule reads `var(--bq-<n>, var(--bq-g-<n>, <garden hex>))`. The renderer writes `--bq-g-*` on the frame's root `<g>` only when `greens` is not `garden`: hexes for a named set, `color-mix()` recipes for a custom colour. The user's own `--bq-<n>` variables still win.
- **`greenery` scales the green pieces in `garland()`.** Below 0.5 it swaps the arm leaf bed for tucked top-down blooms.

**Tech Stack:** TypeScript 6, Vitest, Playwright, Vite 8. Unchanged.

**Spec:** `docs/superpowers/specs/2026-12-14-greens-and-ratio-design.md`. It builds on `docs/superpowers/specs/2026-12-13-floral-frames-design.md`.

## Global Constraints

**Colours and options**
- `greens?: 'garden' | 'sage' | 'forest' | 'olive' | string`, default `'garden'`. The named sets are the hex table in the spec, copied exactly.
- `greenery?: number`, 0–1, clamped, default `0.5`. The default gives about today's balance of greens to blooms.
- An unknown `greens` value, meaning neither a set name nor a valid colour, warns once and falls back to `garden`. No colour may paint black.
- Set names win over CSS colour names: `'olive'` is the set, not the CSS colour `olive`.
- `ink`, `cream`, `shade`, `dew`, `gold` and `amber` are unchanged and not affected by `greens`.

**Layout rules that must keep holding**
- The garden stays deterministic for a seed.
- Greenery grows only out of the box, as `clampOut`/`MIN_OUT` do today.
- No bare stem bases.
- Gaps along the box stay filled at every `greenery` value.

**Budgets (`npm run measure`)**
- At defaults, ≤ 400 elements at 800×500 (max of 20 seeds).
- At greenery 1 and default density, ≤ 440.
- At greenery 0, no more than the default.
- JS min+gz is reported. Removing the sun should offset the new code.

**Process**
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No pushing or merging.

## Review Focus

1. **The user's CSS variables must win over `greens`.** Covered by Task 2's browser test.
2. **A custom green that isn't a colour, such as `'#zz'` or `'red;x:y'`, must not paint black or inject CSS.** Covered by Task 2's options and render tests.
   - A made-up word like `'banana'` is caught in the browser, where `CSS.supports` exists.
   - In `toSVG` under Node it can't be checked; the README says so under limits.
3. **`update({ greens })` and `update({ greenery })` on a live frame must re-plant and recolour.** Covered by Task 3's DOM test.
4. **With `greenery: 0` and only greenery listed in `flowers`** (no blooms, so no tuck kinds), gaps must still be filled. Keep the bed when there's nothing to tuck. Covered by Task 3.
5. **A crescent mirrors pieces:** mirrored halves must keep the same greenery balance. Covered by Task 3, which runs the count test across all four layouts.

---

### Task 1: Remove the sun

**Files:**
- Modify: `src/types.ts` (drop `SunDir` and `sun`)
- Modify: `src/planter/options.ts` (drop `sun` from `Resolved` and `resolveOptions`)
- Modify: `src/planter/directions.ts` (drop `faceSun`, `SUN_DIRS`, `sunAngleAt`; keep `turnTo`)
- Modify: `src/planter/garland.ts` (drop `sunRng`; side and three-quarter heads keep the rot they had without a sun)
- Modify: `src/planter/plant.ts` (drop the crescent sun post-pass, the `go` copy and the unused imports)
- Modify: `demo/index.html`, `demo/main.ts` (drop the sun select and the destroy-and-remake branch)
- Modify: `README.md` (drop the `sun` line in Options, "no `sun`" in Defaults, the "sun never moves stems" paragraph, and the "to clear `sun`" sentence)
- Test: `tests/planter/directions.test.ts`, `tests/planter/garland.test.ts`, `tests/planter/plant.test.ts`

**Interfaces:**
- Produces: `BloomOptions` without `sun`. `Resolved` without `sun`.

- [ ] **Step 1: Replace the sun tests with one guard.** Delete the `faceSun`/`sunAngleAt` tests (directions.test.ts:22–36), `'the sun only turns side and three-quarter heads'` (garland.test.ts:92) and `'crescent heads turn toward the sun on both halves'` (plant.test.ts:68). Add to `tests/planter/options.test.ts`:

```ts
test('there is no sun option', () => {
  const r = resolveOptions({ sun: 'right' } as never, META)
  expect('sun' in r).toBe(false)
})
```

- [ ] **Step 2: Run** `npx vitest run tests/planter/options.test.ts`. Expected: FAIL, because `sun` is still copied onto `Resolved`.
- [ ] **Step 3: Remove the sun** from every file listed. Delete `faceSun`/`sunAngleAt` outright; nothing replaces them. `grep -rni sun src demo README.md` must return only unrelated words.
- [ ] **Step 4: Run** `npm test && npx tsc --noEmit && npm run lint`. Expected: all pass, 0 warnings.
- [ ] **Step 5: Commit:** `refactor: remove the sun option`

---

### Task 2: `greens` option

**Files:**
- Create: `src/greens.ts` (named sets, the custom recipe, colour check)
- Modify: `src/types.ts` (`greens?: 'garden' | 'sage' | 'forest' | 'olive' | string` on `BloomOptions`)
- Modify: `src/planter/options.ts` (`Resolved.greens: Record<GreenToken, string> | null`, where `null` means garden)
- Modify: `src/style.ts` (green token rules read `var(--bq-<n>,var(--bq-g-<n>,<garden hex>))`; non-green tokens unchanged)
- Modify: `src/planter/render.ts` (root `<g>` gets `style="--bq-g-leaf:…;…"` when `options.greens` is not null)
- Test: `tests/greens.test.ts`, `tests/planter/options.test.ts`, `tests/planter/render.test.ts`, `tests/browser/use-recolour.spec.ts`

**Interfaces:**
- Produces:
  - `export type GreenToken = 'leaf' | 'sage' | 'dark' | 'stem' | 'euc' | 'eucl' | 'olive' | 'olived' | 'wire' | 'vein'`
  - `export const GREEN_SETS: Record<'garden' | 'sage' | 'forest' | 'olive', Record<GreenToken, string>>`, exported from `src/index.ts` alongside `PALETTES`
  - `export function isColor(s: string): boolean`
  - `export function greenVars(c: string): Record<GreenToken, string>`, the custom recipe

**Colour check.** `isColor` uses `globalThis.CSS?.supports?.('color', s)` when it exists. Otherwise the string must match:

```
/^(#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|[a-z]+|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^;{}()"'<>]*\))$/i
```

**Custom recipe.** Every value is `color-mix(in oklab,<c>,<mixer> <pct>%)`, with `leaf` being `<c>` itself. The starting values below are tuned so that `'#5f7f3f'` lands near the garden set; adjust by eye.

| token | mixer | % |
|---|---|---|
| sage | white | 22 |
| dark | black | 32 |
| stem | #3a3a1c | 45 |
| euc | #8fb5b8 | 45 |
| eucl | #cfe0dc | 60 |
| olive | #a3a868 | 35 |
| olived | #5c6038 | 40 |
| wire | #4a4a30 | 35 |
| vein | black | 12 |

- [ ] **Step 1: Write the failing tests.**

`tests/greens.test.ts`:

```ts
import { GREEN_SETS, greenVars, isColor } from '../src/greens'
test('the named sets are the spec table', () => {
  expect(GREEN_SETS.garden.leaf).toBe('#5f7f3f'); expect(GREEN_SETS.sage.leaf).toBe('#8a9a6c')
  expect(GREEN_SETS.forest.dark).toBe('#2a4f37'); expect(GREEN_SETS.olive.vein).toBe('#6c7a2c')
  for (const s of Object.values(GREEN_SETS)) expect(Object.keys(s).sort()).toEqual(['dark','euc','eucl','leaf','olive','olived','sage','stem','vein','wire'])
})
test('a custom green derives every token from it', () => {
  const v = greenVars('#4f7a3a')
  expect(v.leaf).toBe('#4f7a3a')
  for (const k of ['sage','dark','stem','euc','eucl','olive','olived','wire','vein'] as const) expect(v[k]).toMatch(/^color-mix\(in oklab,#4f7a3a,/)
})
test('isColor without CSS', () => {
  for (const ok of ['#4f7a3a', '#abc', 'seagreen', 'rgb(1 2 3)', 'oklch(.5 .1 140)']) expect(isColor(ok)).toBe(true)
  for (const bad of ['', '#zz', 'red;x:y', 'url(x)', 'rgb(1,2,3);}', '"red"']) expect(isColor(bad)).toBe(false)
})
```

In `tests/planter/options.test.ts`:

```ts
test('greens: garden by default, named sets, custom, and fallback', () => {
  expect(resolveOptions({}, META).greens).toBeNull()
  expect(resolveOptions({ greens: 'garden' }, META).greens).toBeNull()
  expect(resolveOptions({ greens: 'forest' }, META).greens).toEqual(GREEN_SETS.forest)
  expect(resolveOptions({ greens: 'olive' }, META).greens).toEqual(GREEN_SETS.olive) // the set, not CSS olive
  expect(resolveOptions({ greens: '#4f7a3a' }, META).greens!.leaf).toBe('#4f7a3a')
  const warn = vi.fn()
  expect(resolveOptions({ greens: 'red;x:y' }, META, warn).greens).toBeNull()
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('greens'))
})
```

In `tests/planter/render.test.ts`:
- with `greens: 'forest'`, the root `<g>` style contains `--bq-g-leaf:#3f7650`;
- with defaults, the root `<g>` has no `--bq-g-`;
- `TONE_CSS` contains `.bq-leaf{fill:var(--bq-leaf,var(--bq-g-leaf,#5f7f3f))}` and `.bq-s-stem{stroke:var(--bq-stem,var(--bq-g-stem,#46572c))}`;
- `TONE_CSS` still has `.bq-ink{fill:var(--bq-ink,#3a2430)}`.

In `tests/browser/use-recolour.spec.ts`, two cases:
- a `<use>` of a shape with class `bq-leaf` inside a `<g style="--bq-g-leaf:#3f7650">` computes fill `rgb(63, 118, 80)`;
- with `--bq-leaf:#ff0000` on an ancestor `<div>`, it computes `rgb(255, 0, 0)`.

- [ ] **Step 2: Run** `npx vitest run tests/greens.test.ts tests/planter`. Expected: FAIL, because `src/greens.ts` doesn't exist yet.
- [ ] **Step 3: Implement.** In `src/greens.ts`, add `GREEN_SETS`, `greenVars`, `isColor` and the recipe table. In `resolveOptions`:
  1. A set name gives that set, or `null` for garden.
  2. Otherwise, if `isColor` passes, the value is `greenVars(value)`.
  3. Otherwise, warn `bouquetier: unknown greens "<v>", using garden` and use `null`.

  In `style.ts`:
  - The 10 green tokens take their fallback hexes from `GREEN_SETS.garden`.
  - The `sage` CSS name stays `--bq-sage`.
  - `FIXED` keeps only the non-green tokens.

  In `render.ts`, escape the values with `esc`. The colours are already checked, but the escaping costs nothing.
- [ ] **Step 4: Run** `npm test && npx playwright test tests/browser/use-recolour.spec.ts && npx tsc --noEmit && npm run lint`. Expected: all pass.
- [ ] **Step 5: Commit:** `feat: greens option — named green sets or one custom colour`

---

### Task 3: `greenery` ratio dial

**Files:**
- Modify: `src/types.ts` (`greenery?: number`)
- Modify: `src/planter/options.ts` (`greenery: clamp(opts.greenery ?? 0.5, 0, 1)`)
- Modify: `src/planter/garland.ts`
- Modify: `scripts/measure.ts` (two more budget rows)
- Test: `tests/planter/garland.test.ts`, `tests/planter/plant.test.ts`, `tests/dom/bloom.test.ts`

**Interfaces:**
- Consumes: `Resolved.greenery: number`.

**Mapping.** Let `g = o.greenery` and `gm = 2 * g` (0–2; 1 at the default).

| What | Today | With greenery |
|---|---|---|
| Knot greens | `2 + round(3·density)` | `round((2 + 3·density) · gm)` |
| Arm greens per spot | `1 + chance(.45)` | first green `chance(min(1, gm))`, second `chance(.45 · gm)` |
| Stem leaves | 40% | `min(.8, .4 · gm)` |
| Tails and wisps | as today | when the picked kind is greenery, keep it with chance `min(1, gm)`, else skip it |
| Knot beds (3) | always | unchanged: they cover stem bases |
| Arm bed slots | always | kept with chance `min(1, gm)` |

- **A skipped arm bed slot gets a tuck instead,** at the same spot, scale `rng.range(.5, .7)`. The tuck ignores `clear()`, because filling the gap is the point.
- **If `tuckMix` is empty,** keep the bed slot.

At the default (`gm = 1`) every count and chance equals today's, so the defaults look the same. The RNG draw order may change.

- [ ] **Step 1: Write the failing tests.**

In `tests/planter/garland.test.ts`:
- Add `{ greenery: 0 }` and `{ greenery: 1 }` to `DIALS`, so every existing invariant runs at both ends: on the box, nothing pointing inward, within reach, and real art.
- Add the following:

```ts
test('greenery shifts the balance from greens to blooms', () => {
  for (const seed of ['a', 'b', 'c']) {
    const count = (g: number) => { const p = plantOne(seed, { greenery: g }); return {
      green: p.filter(q => q.role === 'greenery' || q.role === 'leaf' || q.role === 'bed').length,
      tucks: p.filter(q => q.group === 'tuck').length } }
    const lo = count(0), mid = count(.5), hi = count(1)
    expect(lo.green).toBeLessThan(mid.green); expect(mid.green).toBeLessThan(hi.green)
    expect(lo.tucks).toBeGreaterThan(mid.tucks)
    expect(plantOne(seed, { greenery: 0 }).some(q => q.group === 'bed' && q.role === 'bed')).toBe(true) // the knot beds stay
  }
})
test('greenery 0 with only greenery listed still fills the gaps with the bed', () => {
  const p = plantOne('a', { greenery: 0, flowers: ['fern'] })
  expect(p.filter(q => q.role === 'bed').length).toBeGreaterThan(3)
})
```

In `tests/planter/plant.test.ts`: for each layout (`frame`, `corners`, `edge`, `crescent`), the greenery-role count at greenery 0 is less than at greenery 1 for the same seed.

In `tests/dom/bloom.test.ts`:
- `update({ greenery: 0 })` re-plants, so fewer `use` elements reference greenery symbols.
- `update({ greens: 'forest' })` sets `--bq-g-leaf:#3f7650` on the root `<g>`.

- [ ] **Step 2: Run** `npx vitest run tests/planter tests/dom`. Expected: FAIL, because `greenery` is ignored.
- [ ] **Step 3: Implement** the mapping in `garland.ts`.
- [ ] **Step 4: Add two rows to `scripts/measure.ts`,** each as the max of 20 seeds at 800×500:
  - `DOM elements, greenery 1`, budget `<= 440`;
  - `DOM elements, greenery 0`, budget `<= default max`.

  Run `npm run measure`.
  - Expected: element rows ok. Paste the JS row into the report.
  - If greenery 1 is over 440, lower `.45 · gm` toward `.3 · gm` and the stem-leaf cap toward `.6`. Do not cap the dial.
- [ ] **Step 5: Run** `npm test && npx tsc --noEmit && npm run lint`. Expected: all pass.
- [ ] **Step 6: Commit:** `feat: greenery dial — the ratio of greens to blooms`

---

### Task 4: Demo and README

**Files:**
- Modify: `demo/index.html`, `demo/main.ts`
- Modify: `README.md`
- Test: `tests/browser/demo.spec.ts`

**Interfaces:**
- Consumes: `greens`, `greenery` and `palette` arrays, all via `bloom().update()`.

**Demo**
- A `greenery` range slider (0–1, step 0.05, value 0.5) after `wildness`.
- The palette select gains `custom`. Choosing it shows 4 `<input type="color">`, prefilled with meadow `#9fb4d8 #e8a242 #e2a0a8 #e0743f`; their values become `palette: [...]`. The pickers are hidden otherwise.
- A greens select: `garden`, `sage`, `forest`, `olive`, `custom`. `custom` shows one `<input type="color">` (prefill `#5f7f3f`), and its value becomes `greens`.
- Every control calls `update()` on all handles.

**README**
- Options block: add `greens: 'garden'`, with the comment `// 'garden' | 'sage' | 'forest' | 'olive', or any colour: every leaf and stem shade is mixed from it`.
- Options block: add `greenery: 0.5`, with the comment `// 0-1: the ratio of greens to blooms; low fills the gaps with top-down blooms, high with leaves`.
- Show a custom palette array example: `palette: ['#c9a0dc', '#f4c2c2', '#fff0b3', '#a0c4dc']`.
- Defaults line: add `greens: 'garden'` and `greenery: 0.5`.
- Recolouring section:
  - say `greens` sets the green variables;
  - say any `--bq-leaf` and similar variables you set still win;
  - the table's default column shows the garden hexes;
  - mention `GREEN_SETS` next to `PALETTES`.
- Also say that a big `size` needs a bigger `reach` (parked from the last review).
- Limits: in `toSVG` outside a browser, a custom `greens` word that is not a real CSS colour name cannot be checked and paints black.

- [ ] **Step 1: Write the failing test.** In `tests/browser/demo.spec.ts`:
  - choosing `forest` in the greens select makes a frame's root `<g>` carry `--bq-g-leaf:#3f7650`;
  - choosing `custom` in palette shows four colour inputs.
- [ ] **Step 2: Run** `npx playwright test tests/browser/demo.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the demo and README changes.
- [ ] **Step 4: Run** `npm test && npx playwright test && npx tsc --noEmit && npm run lint && npm run measure`. Expected: all pass. Report the measure table.
- [ ] **Step 5: Commit:** `feat: demo greens, greenery and custom palette; README`
