import { rngFrom } from '../src/rng'
import { TONE_CSS } from '../src/style'
import type { View } from '../src/types'
import { DRAWERS } from './draw/index'
import { seedOf, type Keeper } from './keys'
import keepFile from './keep.json'

const SEEDS = 6
document.getElementById('bq-tone')!.textContent = TONE_CSS

const grid = document.getElementById('grid') as HTMLElement
const colour = document.getElementById('colour') as HTMLInputElement
const count = document.getElementById('count') as HTMLElement
let offset = 0
let keep: Keeper[] = (keepFile as { keep: Keeper[] }).keep

const same = (a: Keeper, b: Keeper) => a.seed === b.seed && a.kind === b.kind && a.view === b.view && a.length === b.length
const isKept = (k: Keeper) => keep.some(x => same(x, k))

async function save() {
  count.textContent = `${keep.length} kept`
  await fetch('/keep', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keep }) })
}

function card(k: Keeper): HTMLElement {
  const d = DRAWERS[k.kind as keyof typeof DRAWERS]
  const el = document.createElement('div')
  el.className = 'card' + (isKept(k) ? ' kept' : '')
  el.dataset.seed = k.seed
  const h = Math.max(70, (k.length ?? 0) + 20)
  const { svg } = d.draw(rngFrom(k.seed), k.view, k.length)
  el.innerHTML = `<svg viewBox="-${h / 2} -${h} ${h} ${h + 15}" overflow="visible">${svg}</svg><label><input type="checkbox"${isKept(k) ? ' checked' : ''}> ${k.seed}</label>`
  el.querySelector('input')!.addEventListener('change', e => {
    const on = (e.target as HTMLInputElement).checked
    keep = on ? [...keep, k] : keep.filter(x => !same(x, k))
    el.classList.toggle('kept', on)
    void save()
  })
  return el
}

function render() {
  grid.textContent = ''
  for (const [kind, d] of Object.entries(DRAWERS)) {
    const h = document.createElement('h2')
    h.textContent = `${kind} (${d.role})`
    grid.append(h)
    for (const view of d.views as View[]) {
      for (const length of d.lengths ?? [undefined]) {
        const t = document.createElement('h3')
        t.textContent = [view, length].filter(Boolean).join(' / ')
        const row = document.createElement('div')
        row.className = 'row'
        for (let n = 1 + offset; n <= SEEDS + offset; n++) {
          const k: Keeper = { kind, view, seed: seedOf(kind, view, n, length), ...(length !== undefined ? { length } : {}) }
          row.append(card(k))
        }
        grid.append(t, row)
      }
    }
  }
  count.textContent = `${keep.length} kept`
}

colour.addEventListener('input', () => grid.style.setProperty('--bq-c', colour.value))
document.getElementById('reroll')!.addEventListener('click', () => { offset += SEEDS; render() })
grid.style.setProperty('--bq-c', colour.value)
render()
