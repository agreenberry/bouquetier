# Vanilla JS still to convert

These files are still mostly the original single-page script: dense style, little or no real typing (`@ts-nocheck`). React UI and a few lib modules are already proper TypeScript.

## Needs conversion

- [x] `src/lib/generate.ts` — arrangement / placement / stems / SVG assembly / recipe checks (includes stem `stroke-width`)
- [x] `src/lib/forms.ts` — bloom heads, spikes, filler, accents, wisps, greenery
- [x] `src/lib/geometry.ts` — path helpers, petals, `P` / `CIR`
- [x] `src/lib/arrangement.ts` — `SHAPES`, `FLUSH`, binding point, display names

## Reference only (not runtime)

- [ ] `legacy-index.html` — original single-file app; keep as behavioural reference, not something to “convert in place”

## Already converted (for contrast)

- `src/lib/rng.ts`
- `src/lib/colour.ts`
- `src/lib/types.ts`
- `src/lib/lightbox.ts`
- `src/components/*` (React UI)
