import { library } from '../src/art/library'
import { TONE_CSS } from '../src/style'

document.getElementById('bq-tone')!.textContent = TONE_CSS
document.getElementById('defs')!.innerHTML = library.symbols

const grid = document.getElementById('grid') as HTMLElement
const colour = document.getElementById('colour') as HTMLInputElement
const guides = document.getElementById('guides') as HTMLInputElement
const scaled = document.getElementById('scaled') as HTMLInputElement

// largest symbol extent, so "true relative size" draws every card at one scale
const PAD = 6
const biggest = Math.max(...library.meta.map(m => Math.max(m.box[2], m.box[3]))) + PAD * 2

const groups = new Map<string, typeof library.meta>()
for (const m of library.meta) {
  const key = `${m.kind} (${m.role})`
  groups.set(key, [...(groups.get(key) ?? []), m])
}

function render() {
  grid.textContent = ''
  for (const [key, metas] of groups) {
    const h = document.createElement('h2')
    h.textContent = `${key} · ${metas.length}`
    const row = document.createElement('div')
    row.className = 'row'
    for (const m of metas) {
      const [x, y, w, hgt] = m.box
      const vb = scaled.checked
        ? `${x + w / 2 - biggest / 2} ${y + hgt / 2 - biggest / 2} ${biggest} ${biggest}`
        : `${x - PAD} ${y - PAD} ${w + PAD * 2} ${hgt + PAD * 2}`
      const card = document.createElement('div')
      card.className = 'card'
      card.innerHTML =
        `<svg viewBox="${vb}" overflow="visible" style="--bq-c:${colour.value}">` +
        `<use href="#${m.id}"/>` +
        `<g class="guide" fill="none" stroke-width="0.5" vector-effect="non-scaling-stroke">` +
        `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" stroke="#9ab" stroke-dasharray="2 2"/>` +
        `<circle cx="0" cy="0" r="1.5" fill="#c33" stroke="none"/>` +
        (m.role === 'bloom' ? `<circle cx="${m.center[0]}" cy="${m.center[1]}" r="1.5" fill="#36c" stroke="none"/>` : '') +
        `</g></svg>` +
        `<small>${m.id} · ${m.view}${m.length ? ` · len ${m.length}` : ''} · ${Math.round(w)}×${Math.round(hgt)}</small>`
      row.append(card)
    }
    grid.append(h, row)
  }
}

colour.addEventListener('input', render)
guides.addEventListener('change', () => document.body.classList.toggle('guides', guides.checked))
scaled.addEventListener('change', () => { document.body.classList.toggle('scaled', scaled.checked); render() })
document.body.classList.add('guides')
render()
