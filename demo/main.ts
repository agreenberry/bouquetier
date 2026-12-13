import { bloom, type BloomHandle, type BloomOptions } from '../src/index.ts'

const cards: [string, BloomOptions][] = [
  ['card-frame', { layout: 'frame' }],
  ['card-corners', { layout: 'corners', corners: ['tl', 'br'] }],
  ['card-edge', { layout: 'edge', edge: 'bottom' }],
  ['card-crescent', { layout: 'crescent' }],
]

const form = document.getElementById('controls') as HTMLFormElement
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement

function dials(): BloomOptions {
  const num = (n: string) => Number(field(n).value)
  return {
    density: num('density'), wildness: num('wildness'), reach: num('reach'), overlap: num('overlap'),
    sun: (field('sun').value || undefined) as BloomOptions['sun'],
    palette: field('palette').value,
  }
}

function showValues() {
  for (const out of form.querySelectorAll('output')) out.value = (out.previousElementSibling as HTMLInputElement).value
}
showValues()

const make = (): BloomHandle[] => cards.map(([id, layout], i) =>
  bloom(document.getElementById(id)!, { ...layout, ...dials(), seed: `demo-${i + 1}`, grow: 'visible' }),
)
let handles = make()

form.addEventListener('input', (e) => {
  showValues()
  // update() ignores undefined values, so clearing the sun means planting afresh with the same seeds
  if ((e.target as HTMLElement).getAttribute('name') === 'sun' && !field('sun').value) {
    handles.forEach((h) => h.destroy())
    document.querySelectorAll('.card > svg').forEach((n) => n.remove())
    handles = make()
    return
  }
  const d = dials()
  for (const h of handles) h.update(d)
})
document.getElementById('regrow')!.addEventListener('click', () => handles.forEach((h) => h.regrow()))
