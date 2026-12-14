import { bloom, type BloomHandle, type BloomOptions } from '../src/index.ts'

const cards: [string, BloomOptions][] = [
  ['card-frame', { layout: 'frame' }],
  ['card-corners', { layout: 'corners', corners: ['tl', 'br'] }],
  ['card-edge', { layout: 'edge', edge: 'bottom' }],
  ['card-crescent', { layout: 'crescent' }],
]

const form = document.getElementById('controls') as HTMLFormElement
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement

const paletteColors = document.getElementById('palette-colors')!
const greensColor = document.getElementById('greens-color') as HTMLInputElement

function dials(): BloomOptions {
  const num = (n: string) => Number(field(n).value)
  const palette = field('palette').value
  const greens = field('greens').value
  paletteColors.hidden = palette !== 'custom'
  greensColor.hidden = greens !== 'custom'
  return {
    density: num('density'), wildness: num('wildness'), greenery: num('greenery'), reach: num('reach'), overlap: num('overlap'),
    palette: palette === 'custom'
      ? [...paletteColors.querySelectorAll('input')].map((i) => i.value)
      : palette,
    greens: greens === 'custom' ? greensColor.value : greens,
  }
}

function showValues() {
  for (const out of form.querySelectorAll('output')) out.value = (out.previousElementSibling as HTMLInputElement).value
}
showValues()

// a fresh garden on every load; the seeds stay fixed for this page so the sliders re-plant the same gardens
const run = Math.random().toString(36).slice(2, 8)
const make = (): BloomHandle[] => cards.map(([id, layout], i) =>
  bloom(document.getElementById(id)!, { ...layout, ...dials(), seed: `demo-${run}-${i + 1}`, grow: 'visible' }),
)
let handles = make()
dials() // show or hide the colour pickers to match the selects

form.addEventListener('input', () => {
  showValues()
  const d = dials()
  for (const h of handles) h.update(d)
})
document.getElementById('regrow')!.addEventListener('click', () => handles.forEach((h) => h.regrow()))
