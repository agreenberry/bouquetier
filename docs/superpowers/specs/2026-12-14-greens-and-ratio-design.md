# Greens, greenery ratio, no sun — design

Short design for a small change to the floral-frames package. Builds on
`2026-12-13-floral-frames-design.md`; everything not mentioned there stays as it is.

## Intent

The user looked at the finished demo and found three things wrong:

- **The sun makes the flowers look weird.** Turning the bloom faces does not have the effect they hoped for. Remove it.
- **The greens look washed out**, and there is no way to choose them from `bloom()`. Today the greenery is ten separate
  CSS variables of greyish sage, with no option at all.
- **They can't control how much green there is.** Sometimes they want less green and more flowers. They also want the
  gaps along the box filled with either leaves or top-down blooms.

They like the four flower palettes and want an override. That means their own list of colours in place of a palette,
which the code already accepts but the demo does not offer.

## Goals

1. Remove `sun` completely: the option, its type (`SunDir`), the code that turns faces, the demo control, the README
   text and its tests.
2. A `greens` option: a named set, or a single colour of the user's.
3. A `greenery` dial, 0–1, for the ratio of greens to blooms.
4. The demo offers a custom flower palette, a greens chooser and the greenery dial.

## Non-goals and anti-goals

- No redrawing of the art. The user saw no difference between "deeper colour" (B) and "deeper + less see-through" (C)
  in the mockups, so the leaves keep their watercolour transparency. *(Builder's call, stated to the user: revisit
  only if the default still reads as washed out.)*
- No separate `fill` option. The `greenery` dial decides what fills the gaps.
- No per-piece random greens (a list of greens). One set colours the whole frame.
- No change to flower palettes, beyond the demo exposing the custom list.
- Must not break: the 400-element budget as the original spec defines it (800×500 at default dials, now including
  greenery 0.5), the rule that greenery only grows out of the box, and no bare stem bases.

## Decided

### `greens`

`greens?: 'garden' | 'sage' | 'forest' | 'olive' | string`, default `'garden'`.

The named sets are the mockup colours (`.superpowers/brainstorm/74479-1797276211/content/greens.html`):

| token | garden (B/C, default) | sage (A, today) | forest (D) | olive (E) |
|---|---|---|---|---|
| leaf | #5f7f3f | #8a9a6c | #3f7650 | #7a8a2e |
| sage | #7f9a5e | #a3b08c | #6a9774 | #9aa656 |
| dark | #3d5a2a | #5f6e48 | #2a4f37 | #4f5a1c |
| stem | #46572c | #56603f | #33503a | #4f5622 |
| euc | #6c9384 | #9cb0a2 | #5f8f8a | #8a9c6a |
| eucl | #98b8a6 | #bccabd | #8fb5ad | #b1bd8c |
| olive | #74904c | #98a68a | #5d855a | #8d963c |
| olived | #536b36 | #77866b | #3f6143 | #646b26 |
| wire | #506238 | #6f7a5c | #3f5c44 | #5d6428 |
| vein | #55703c | #76835a | #4a6e52 | #6c7a2c |

- **Any other string is the user's own green.** All ten tokens are derived from it in CSS with `color-mix(in oklab, …)`,
  as the petal tones are derived from `--bq-c`. The mixes should reproduce roughly the `garden` relationships when given
  `#5f7f3f`: sage lighter, dark and stem darker, euc/eucl toward blue-grey, olive/olived toward grey-yellow.
- **An unknown name falls back to `garden`** with one warning, like `palette`. A string that isn't a colour behaves like
  a bad flower colour: it must not paint black.
- **The user's own CSS variables still win.** `--bq-leaf`, `--bq-sage` and the rest, set on the element or an
  ancestor, override whatever `greens` chose.
- `ink`, `cream`, `shade`, `dew`, `gold` and `amber` are not greens and are unchanged. `dew` stays fixed.
- `toSVG` and `<Bloom>` take `greens` the same way.

### `greenery`

`greenery?: number`, 0–1, clamped, default 0.5. The default must give about today's balance of greens to blooms.

- It scales the green pieces: knot greens, greenery arms, tails, greenery wisps and stem leaves.
- **Low (toward 0):** few green sprays and stem leaves. The gaps along the box are filled with stemless top-down blooms
  (the tuck art) instead of the leaf bed. At 0 there is no leaf bed, and bed leaves under knots may remain only where
  needed to cover a stem base.
- **High (toward 1):** more sprays, and the full leaf bed.
- **Gaps stay filled at every setting**, by leaves, blooms or both. No bare box edge and no bare stem bases.
- `update({ greenery })` re-plants with the same seed, like the other dials.

### Demo

- The palette dropdown gains `custom`, which shows four colour pickers. Their values become the `palette` array.
- A greens dropdown (garden, sage, forest, olive, custom) with one colour picker for custom.
- A greenery slider beside density and wildness.
- The sun control is removed.

### README

- Remove the sun.
- Document `greens` and `greenery`, with a custom palette array example next to the named palettes.
- In the recolouring table, the green variables still override `greens`.

## Left to the builder

- How `greens` reaches the CSS: for example, the planter emits the set's ten values as custom properties on the
  `<svg>`, with the CSS rule `var(--bq-leaf, var(--bq-g-leaf))` so the user's variables win.
- The exact colour-mix recipe for a custom green.
- How `greenery` maps onto counts and probabilities, and how many tucks replace the bed at low values.
- Keeping the element budget at defaults. Raised dials may go over it, as density 1 (≈650) and wildness 1 (≈430) already
  do. Greenery 1 at default density should stay near the budget (aim ≤ 440), and greenery 0 should not be heavier
  than the default.

## Checks

- Unit tests:
  - no `sun` anywhere in the types or options;
  - each named `greens` set and a custom colour resolve;
  - an unknown name warns and falls back;
  - greenery 0 has clearly fewer greenery pieces than greenery 1 for the same seed, and more blooms filling gaps;
  - the element budget holds at defaults, greenery 1 at default density stays ≤ 440, and greenery 0 ≤ the default;
  - nothing points into the box at every greenery value.
- Browser test: a stem's computed fill is still none, and a leaf's computed fill changes with `greens`.
- `npm run measure`: report the JS size. Removing the sun should offset the new code.
