import { bloom } from '../src/index.ts'
import { playground } from './playground.ts'
import { examples } from './examples.ts'
import { flowers } from './flowers.ts'
import { copy } from './ui.ts'

bloom(document.getElementById('hero')!, { layout: 'crescent', palette: 'blush', density: 0.6, reach: 120, seed: 'bouquetier-1', grow: true })

const pg = playground()
examples(pg)
void flowers(pg)

for (const b of document.querySelectorAll<HTMLElement>('[data-copy]')) b.addEventListener('click', () => copy(b, b.dataset.copy!))
