---
name: drawing-watercolor-flowers
description: >-
  Draws bouquetier watercolor SVG flowers from a reference image or written
  inspiration (species, palette, mood). Asks for that inspiration before any
  SVG. Use when turning a flower photo, species note, or paint description
  into SVG with three views: bloom (face), on stem, and side. Triggers:
  images, inspiration, SVG, watercolor, bloom, stem, side.
---

# Drawing watercolor flowers

Paint the referenced species in this repo's soft-wash SVG. Bloom, on stem, and side share one petal vocabulary. A recoloured peony is a failed flower.

## Ask first

Before any petal, ask for inspiration: a reference image, a written note, or both. If none was supplied, stop. Do not invent species traits, palette, or petal structure to fill the gap.

If a reference is already attached, use it. Record what you took — silhouette, outer petals, layers, centre, stem, leaves, palette — in the sheet below. A photo decides structure. A written note decides species, palette, and mood. When both exist, the image wins on structure and the note wins on palette and mood.

Do not copy the picture, a signature, a copyright line, or embed the photo in the SVG.

Read `src/lib/wash.ts` and the closest species module before writing. If an export named here has moved, follow the file.

| Reference | Read |
| --- | --- |
| Open rays, air between petals | `src/lib/flowers/cosmos.ts` |
| Narrow rays, textured disc | `src/lib/flowers/daisy.ts` |
| One whorl of broad petals, dark eye | `src/lib/flowers/anemone.ts` |
| Rose spiral, gold eye | `src/lib/flowers/ranunculus.ts`, `src/lib/flowers/ranunculus-layout.ts` |
| Overlapping tepals, not a ring | `src/lib/flowers/tulip.ts` |
| Dense irregular mound, stamens | `src/lib/peony.ts`, `src/lib/peony-layout.ts` |

Do not start from `HEADS` in `src/lib/forms.ts`. Those heads use `petalD` and `P()`, which ink a petal edge. Watercolor petals have `stroke="none"`.

## Read the reference

Fill this sheet from the inspiration before any SVG. A note names the species; it does not invent a petal count the reference did not show.

```
Species:
Silhouette: radial-open | cupped-mound | goblet | spike | cluster
Outer petals: count, tip (point | notch | round | broad | tepal), gaps (air | touching | overlapping)
Layers: how many, and what changes inward (size, colour, shape)
Centre: disc | button | eye | stamens | none — colour
Stem: thin or thick, straight or curved
Leaves: needle | lance | lobe | compound | clasping | none
Palette: petal hex, paler mix, center hex
```

Count the outer whorl you see. Cosmos is 8 notched rays. Daisy is one ring of narrow rays. Anemone is one whorl. Tulip is three overlapping tepals. Peony is many irregular petals. A spike or cluster stays that habit in all three views: a short length, a long stem of the same florets, and a profile of those florets. Do not turn it into a round head.

## Wash

Build petals with `paintWash` from `src/lib/wash.ts`. Pass the caller's `Rng` from `src/lib/rng.ts`. Do not call `Math.random`.

`WashRow` is `[rot, x, y, sx, sy, pathKey, mixTowardWhite, opacity, innerWash]`.

- Store two to four cubics in a `PATHS` record. Base near `y = 0..8`, tip toward negative Y, so `rotate` spins the petal around the flower centre. Length roughly 40–80, same units as cosmos and peony.
- `ring(n, key, sx, lift, opacity, opts)` builds a full whorl. `arc(...)` builds a fan between two angles. `opts.sy` foreshortens, `opts.y` shifts along the petal, `opts.heart` sets the inner wash.
- `paintWash` draws every petal white first (paper; the page must not show through), then `mix(colour, '#FFFFFF', mixTowardWhite)` at `fill-opacity`. A non-zero `innerWash` paints the same path in the pure colour at `scale(0.56)`. A layer `veil` (a scale around 0.75–0.85) paints a paler smaller copy in that same placement when the reference keeps pigment at the rim. Petal nodes are `stroke="none"`.
- Put the centre on that layer's `after`: `disc`, `dots`, `blob`, or a white ellipse under a coloured ellipse. Stamens may be short round-capped strokes, as in `peony.ts`. Petals may not.
- `spin` jitters rotation and scale. Tight cups about 1–2 (tulip). Loose rays about 3–4 (cosmos, anemone).
- Petal colour is the reference hex on `BloomColour`. A layer's `ink` overrides that dye when the reference changes colour inward; the dye tints the structure. Greens are `G.fern`, `G.sage`, and `G.stem` from `src/lib/colour.ts` unless the reference leaves are a different green.

Leaves use `washed(path, fill, opacity)` or `veined(...)`. Prefer `SILHOUETTE` (`needle`, `lance`, `lobe`, `pinna`, `sepal`, `round`) when it matches; otherwise add a cubic. `stem(d, width)` is fill none, stroke `G.fern`, `stroke-linecap="round"`, width about 1.6–2.4.

One `bloom(colour, rng)` string feeds the face and the on-stem view. The side view calls `paintWash` again with different layers and the same `PATHS`.

## Three views

Put a new species in `src/lib/flowers/{id}.ts`:

```
{id}Face(R, colour, rng)   // origin at 0,0; group(`scale(R / native)`, bloom)
{id}OnStem(colour, rng)    // leaves, then stem, then the face bloom on the stem tip
{id}Side(colour, rng)      // its own layers; stem comes out from under the bloom
```

`native` is the unscaled radius (`cosmosFace` uses `R / 82`, peony `R / 96`). Scale with `f2` from `src/lib/geometry.ts`.

Keep the file under about 200 lines. If hand-placed rows would pass that, split like peony: paths and layer rows in `{id}-layout.ts`, drawing functions in `{id}.ts`.

Study canvas, same as peony and cosmos: on-stem bloom near `(150, 108–132)`, stem down to about `y = 328`, framed `0 0 280 340`. Side bloom near `(140, 140–200)`, stem to about `y = 308`.

**Bloom.** Face-on head. Radial flowers use `ring`. Goblets use overlapping paths (tulip `back` / `left` / `right`), not a ring. A spiral or an irregular mound is hand-placed rows with uneven gaps, as in the peony, so the head is not a perfect circle.

**On stem.** SVG order is paint order. Emit leaves, then `stem(...)`, then `group('translate(...)', bloom(...))`. The stem's top coordinate sits inside the bloom. Leaves attach to the stem. Reuse the face `bloom`, not the side layers. A squash such as peony's `scale(0.62 0.5)` may seat the head; it is still the face.

**Side.** Rebuild so the bloom has depth. Copy the fan from `cosmosSide`:

- Far petals: `arc` across the top. Petals facing the camera get `sy` about `0.4`. Petals at the left and right edges keep `sy` near `1`.
- Centre: the face motif as an ellipse (`rx > ry`) or a button, shifted up, on that layer's `after`.
- Near petals: a later layer, `arc` around 150–210 degrees, `y` positive, drawn after the throat so they overlap it.
- Goblets: a different path set (tulip `edge`, `lip`, and a dark slit), not a squashed face.

The side view must not be the bloom rotated 90 degrees with no structure change.

Herbarium panels come from `flowerViews` in `src/lib/specimen.ts`. Return `{ bloom, stem, side }`, each passed through the local `frame` helper. Keys are `bloom`, `stem`, and `side`. `FlowerDetails` titles them Bloom, On a stem, and Side view. Frame the face as `frame({id}Face(48, colour, rng), '-72 -72 144 144')`, the stem study as `0 0 280 340`, and the side study from peony's `24 48 232 276`, widened if the drawing clips. Build `stem` and `side` from `{id}OnStem` and `{id}Side`. Do not use the generic `onStem(head)` wrapper; it only translates a face onto a curve and supplies no side.

When the bouquet should place this species, `HEADS[id]` in `src/lib/forms.ts` returns `{id}Face(R, c, rng)`. Leave `src/lib/generate.ts` and the bow alone.

## Checks

Stop when every line is true:

- Outer petal count, petal shape, centre, and leaf habit match the species sheet.
- Blooms of the same species are recognizable across all three views: same `PATHS`, same centre motif.
- The on-stem view connects bloom to stem: the stem path runs under the bloom group. Leaves precede the stem; the bloom follows.
- The side view is its own `WashLayer`s (fans or profile paths), not `{id}Face` inside `rotate(90)` or `rotate(-90)`.
- Palette comes from the reference: petal fills are `mix` of that hex toward white.
- No photoreal embedded images inside the SVG: no `<image>`, bitmap `href`, or `foreignObject`.
- Petal nodes have `stroke="none"`. The only paper is the white underpaint `paintWash` and `washed` already emit.

| Excuse | What to draw instead |
| --- | --- |
| Recolour the peony paths | New `PATHS` and the reference's outer count |
| Rotate the face for the side | `arc` fans or profile paths, near layer last |
| A floating head on the generic curve | `{id}OnStem`: stem end covered by the bloom |
| One stroked `petalD` head | `paintWash` only |
