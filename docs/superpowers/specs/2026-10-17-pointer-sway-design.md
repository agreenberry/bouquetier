# Pointer Sway — Design Spec

Organic cursor-and-scroll-driven sway for the bouquet SVG, making flowers feel alive.

---

## Goal

When the user moves their cursor over the bouquet or scrolls the page, the flowers sway as if brushed by a breeze. Different flower roles react with different weights: greenery sways loosely, focal flowers are heavy and nearly still, stems don't move at all.

## Constraints

- Gated behind the existing `animate` toggle in `BouquetierState`
- Respects `prefers-reduced-motion` — sway is fully disabled when the media query matches
- No new dependencies — pure React + DOM
- Only GPU-composited `transform` writes — no layout or paint
- Must not conflict with the existing CSS growth animations (`.anim .grow`, `.anim .open`)

---

## Approach: requestAnimationFrame spring simulation

### Spring model

Each `[data-role]` group in the SVG gets its own spring with two axes (x, y). Per frame:

```
velocity += (target - current) * tension - velocity * friction
current += velocity
```

Role-specific spring constants:

| Role(s)                        | tension | friction | maxOffset (px) |
|--------------------------------|---------|----------|----------------|
| `greenery`, `drape`            | 0.03    | 0.85     | 6              |
| `wisp`, `filler`, `fill`      | 0.04    | 0.87     | 4              |
| `secondary`, `accent`, `line` | 0.05    | 0.90     | 3              |
| `focal`                       | 0.06    | 0.92     | 2              |
| `ribbon`                      | 0.08    | 0.95     | 1              |
| `cut-stems`, `stems` (layer)  | —       | —        | 0 (no movement)|

### Input sources

**Cursor:**
- `pointermove` on the stage element → compute cursor position relative to stage center as normalised `(-1…+1, -1…+1)`
- `pointerleave` → target drifts back to `(0, 0)`; the spring eases it back naturally
- Pointer events cover mouse and touch

**Scroll:**
- Passive `scroll` listener on `window` tracks scroll velocity (frame-to-frame delta)
- Velocity maps to a horizontal sway offset — wind blowing from one side
- Scrolling down → flowers sway left; scrolling up → sway right
- As scroll velocity → 0, sway target → 0

**Combined target:**
- `target = cursorOffset + scrollOffset`
- Each role's `maxOffset` clamps the result

### Performance

- `pointermove` is not throttled with a separate timer — the rAF loop simply reads the latest stored pointer position each frame
- Scroll listener uses `{ passive: true }`
- Only `transform: translate(dx, dy)` is written to each group — fully composited, no reflow

---

## Architecture

### New file

`src/hooks/usePointerSway.ts` — a single custom hook.

### Hook signature

```ts
usePointerSway(
  stageRef: RefObject<HTMLDivElement | null>,
  enabled: boolean
)
```

- `stageRef` — the existing `stageRef` from `Bouquetier`
- `enabled` — `state.animate && !prefersReducedMotion()`

### Internal lifecycle

1. **Mount (when enabled):** Query the stage's SVG for `[data-role]` and `[data-layer]` groups. Build a map: `{ element, spring: { x, y, vx, vy }, config }`.
2. **Event listeners:** Register `pointermove`/`pointerleave` on the stage, passive `scroll` on `window`.
3. **Animation loop:** A single `requestAnimationFrame` callback iterates all tracked groups, runs the spring math, and writes `transform`.
4. **SVG changes:** A `MutationObserver` on the stage div watches for child changes (the SVG is replaced via `dangerouslySetInnerHTML`). When the observer fires, re-scan for groups and reset springs.
5. **Cleanup / disabled:** Cancel rAF, remove listeners and observer, reset all transforms to `''`.

### Growth animation conflict

The existing CSS growth animations (`.anim .grow`, `.anim .open`) use `transform` on the same `[data-role]` groups. To avoid conflict:

- The sway hook waits ~3 seconds after an SVG change before starting to apply sway transforms. The longest `--d` delay is `1500ms + 350ms jitter = 1850ms`, and the longest animation is 900ms, giving a worst-case finish of ~2750ms. A 3s wait provides a comfortable margin.
- During the wait, the rAF loop runs but skips writing transforms, only updating spring state so the transition is smooth once the delay ends.

### Integration in Bouquetier.tsx

One line:

```tsx
usePointerSway(stageRef, state.animate && !reduce)
```

No other component changes needed.

---

## Testing plan

1. **Manual:** Move cursor over the bouquet, verify flowers sway with different weights. Scroll page up/down, verify lateral sway. Toggle `animate` off, verify sway stops and transforms are cleared.
2. **Reduced motion:** Set `prefers-reduced-motion: reduce` in dev tools, verify no sway.
3. **Seed change:** Change the seed, verify growth animations play first, then sway takes over after ~1.5s.
4. **Mobile:** Touch and drag over the bouquet on a touch device / simulator, verify sway responds.
5. **Performance:** Profile with Chrome DevTools — confirm no layout/paint, only composite.

---

## Out of scope (future)

- Per-flower variation within a role (individual flower jitter)
- Idle breathing animation when nothing is happening
- Tilt / 3D perspective effect on the stage card
