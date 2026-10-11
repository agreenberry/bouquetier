# Bouquetier

Procedural SVG bouquets, arranged by rule and grown by chance.

This repo is both:

1. A standalone tool (Vite + React demo, deployable to GitHub Pages)
2. A reusable package surface your larger app can import

## Develop

```bash
npm install
npm run dev
```

## Build the demo

```bash
npm run build
npm run preview
```

The Vite `base` is `/bouquetier/` for GitHub Pages at `https://<user>.github.io/bouquetier/`.

## Use from another app

Install from git (until published to npm):

```bash
npm install git+https://github.com/agreenberry/bouquetier.git
```

Headless generator:

```ts
import { generateBouquet } from 'bouquetier'

const result = generateBouquet({
  seed: 'larkspur-417',
  harmony: 'analogous',
  key: 'delphinium',
  shape: 'posy',
  flush: 'full',
})

console.log(result.svg)
```

Full UI shell:

```tsx
import { Bouquetier } from 'bouquetier/react'
import 'bouquetier/bouquetier.css'

export function Page() {
  return <Bouquetier />
}
```

## Layout

- `src/lib/` — pure generator (rng, colour, geometry, forms, arrangement, lightbox helpers)
- `src/components/` — React UI shell
- `src/index.ts` — headless exports
- `src/react.ts` — React exports
- `legacy-index.html` — original single-file app kept as a behavioural reference

Florist-rule and “how to update the flowers” comments live next to the arrangement/form logic in `src/lib/`.
