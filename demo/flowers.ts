import type { ArtMeta, Kind } from '../src/index.ts'
import { KINDS, type Playground } from './playground.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
const PAD = 4

/** A few drawings of one kind, preferring different views. */
function pick(metas: ArtMeta[], n: number): ArtMeta[] {
  const out: ArtMeta[] = []
  for (const m of metas) if (out.length < n && !out.some((o) => o.view === m.view)) out.push(m)
  for (const m of metas) if (out.length < n && !out.includes(m)) out.push(m)
  return out
}

/** The gallery of every kind, drawn from the same symbols bloom() uses. */
export async function flowers(pg: Playground): Promise<void> {
  const [{ library }, { TONE_CSS }] = await Promise.all([import('../src/art/library.ts'), import('../src/style.ts')])
  const tone = document.createElement('style')
  tone.textContent = TONE_CSS
  document.head.append(tone)
  // bloom() adds the shared sprite once per page, checked by its id; add it here if no frame has yet
  if (!document.getElementById('bq-sprite')) {
    const sp = document.createElementNS(SVG_NS, 'svg')
    sp.id = 'bq-sprite'
    sp.setAttribute('width', '0')
    sp.setAttribute('height', '0')
    sp.setAttribute('style', 'position:absolute')
    sp.setAttribute('aria-hidden', 'true')
    sp.innerHTML = `<defs>${library.symbols}</defs>`
    document.body.append(sp)
  }

  const list = document.getElementById('flower-list')!
  const colour = document.getElementById('flower-colour') as HTMLInputElement
  const paint = () => list.style.setProperty('--bq-c', colour.value)
  colour.addEventListener('input', paint)
  paint()

  for (const g of KINDS) {
    const section = document.createElement('div')
    section.className = 'fgroup'
    section.innerHTML = `<h3>${g.label}</h3><div class="fgrid"></div>`
    const grid = section.querySelector('.fgrid')!
    for (const kind of g.kinds) {
      const metas = library.meta.filter((m) => m.kind === kind)
      if (!metas.length) continue
      const card = document.createElement('div')
      card.className = 'fcard'
      const art = document.createElement('div')
      art.className = 'art'
      for (const m of pick(metas, kind === 'tulip' || kind === 'hyacinth' || kind === 'snapdragon' ? 3 : 2)) {
        const [x, y, w, h] = m.box
        const svg = document.createElementNS(SVG_NS, 'svg')
        svg.setAttribute('viewBox', `${x - PAD} ${y - PAD} ${w + PAD * 2} ${h + PAD * 2}`)
        svg.setAttribute('aria-hidden', 'true')
        svg.innerHTML = `<use href="#${m.id}"/>`
        art.append(svg)
      }
      const name = document.createElement('code')
      name.textContent = kind.includes("'") ? `"${kind}"` : `'${kind}'`
      const count = document.createElement('small')
      count.textContent = `${metas.length} drawings`
      const add = document.createElement('button')
      add.type = 'button'
      add.textContent = 'grow in playground'
      add.addEventListener('click', () => {
        pg.toggleFlower(kind as Kind, true)
        document.getElementById('playground')!.scrollIntoView()
      })
      card.append(art, name, count, document.createElement('br'), add)
      grid.append(card)
    }
    list.append(section)
  }
}
