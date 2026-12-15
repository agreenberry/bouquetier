import { bloom, PALETTES, type BloomOptions, type Corner, type FlowerSpec, type Kind } from '../src/index.ts'
import { jsSnippet, reactSnippet, staticSnippet } from './snippet.ts'
import { copy, highlight, newSeed } from './ui.ts'

export const KINDS: { label: string; kinds: Kind[] }[] = [
  { label: 'flowers', kinds: ['rose', 'peony', 'cosmos', 'anemone', 'daisy', 'sweet pea', 'tulip', 'hyacinth', 'snapdragon'] },
  { label: 'greenery', kinds: ['fern', 'eucalyptus', 'olive', 'sprig', 'grass', 'tendril'] },
  { label: 'filler', kinds: ["baby's breath", "queen anne's lace", 'larkspur', 'buds'] },
]

type Tab = 'js' | 'react' | 'static'

export type Playground = {
  /** Show these options (and seed) in the controls and the preview. */
  load(o: BloomOptions): void
  /** Toggle one kind in the flower list. */
  toggleFlower(kind: Kind, on: boolean): void
}

export function playground(): Playground {
  const form = document.getElementById('controls') as HTMLFormElement
  const box = document.getElementById('pg-box') as HTMLElement
  const code = document.getElementById('code') as HTMLElement
  const paletteColors = document.getElementById('palette-colors') as HTMLElement
  const greensColor = document.getElementById('greens-color') as HTMLInputElement
  const chips = document.getElementById('flower-chips') as HTMLElement
  const el = <T extends Element = HTMLInputElement>(name: string) => form.elements.namedItem(name) as unknown as T
  const all = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`[name="${name}"]`)]
  const checked = (name: string) => form.querySelector<HTMLInputElement>(`[name="${name}"]:checked`)?.value

  for (const g of KINDS) {
    const head = document.createElement('span')
    head.className = 'group'
    head.textContent = g.label
    const seg = document.createElement('div')
    seg.className = 'seg small'
    seg.innerHTML = g.kinds.map((k) => `<label><input type="checkbox" name="flower" value="${k}" /><span>${k}</span></label>`).join('')
    chips.append(head, seg)
  }

  // per-flower colours from an example, kept while that flower stays picked
  const flowerColors = new Map<string, string>()
  let tab: Tab = 'js'

  function read(): BloomOptions {
    const layout = checked('layout') as BloomOptions['layout']
    const shape = checked('shape')
    const palette = el<HTMLSelectElement>('palette').value
    const greens = el<HTMLSelectElement>('greens').value
    const num = (n: string) => Number(el(n).value)
    const flowers: FlowerSpec[] = all('flower').filter((i) => i.checked).map((i) => {
      const kind = i.value as Kind
      const color = flowerColors.get(kind)
      return color ? { kind, color } : kind
    })
    return {
      layout,
      corners: all('corner').filter((i) => i.checked).map((i) => i.value as Corner),
      edge: checked('edge') as BloomOptions['edge'],
      symmetric: el('symmetric').checked,
      shape: shape === 'path' ? el<HTMLTextAreaElement>('path').value.trim() : shape,
      flowers,
      palette: palette === 'custom' ? [...paletteColors.querySelectorAll('input')].map((i) => i.value) : palette,
      greens: greens === 'custom' ? greensColor.value : greens,
      greenery: num('greenery'), density: num('density'), wildness: num('wildness'),
      overlap: num('overlap'), reach: num('reach'), size: num('size'),
      seed: el('seed').value,
    }
  }

  function write(o: BloomOptions) {
    const set = (name: string, value: string) => all(name).forEach((i) => { i.checked = i.value === value })
    set('layout', o.layout ?? 'frame')
    const corners = o.corners ?? ['tl', 'br']
    all('corner').forEach((i) => { i.checked = corners.includes(i.value as Corner) })
    set('edge', o.edge ?? 'bottom')
    el('symmetric').checked = !!o.symmetric
    const shape = o.shape ?? 'rect'
    const named = ['rect', 'arch', 'oval'].includes(shape)
    set('shape', named ? shape : 'path')
    if (!named) el<HTMLTextAreaElement>('path').value = shape
    flowerColors.clear()
    const kinds = (o.flowers ?? []).map((f) => {
      if (typeof f === 'string') return f
      if (f.color) flowerColors.set(f.kind, f.color)
      return f.kind
    })
    all('flower').forEach((i) => { i.checked = kinds.includes(i.value as Kind) })
    const pal = el<HTMLSelectElement>('palette')
    if (Array.isArray(o.palette)) {
      pal.value = 'custom'
      const colours = [...o.palette, ...PALETTES.meadow].slice(0, 4)
      paletteColors.querySelectorAll('input').forEach((i, n) => { i.value = colours[n] })
    } else pal.value = o.palette ?? 'meadow'
    const greens = el<HTMLSelectElement>('greens')
    if (o.greens && !['garden', 'sage', 'forest', 'olive'].includes(o.greens)) {
      greens.value = 'custom'
      greensColor.value = o.greens
    } else greens.value = o.greens ?? 'garden'
    const defaults: Record<string, number> = { greenery: 0.5, density: 0.5, wildness: 0.4, overlap: 20, reach: 110, size: 1 }
    for (const [k, d] of Object.entries(defaults)) el(k).value = String((o as Record<string, unknown>)[k] ?? d)
    el('seed').value = o.seed ?? newSeed()
  }

  function sync() {
    const layout = checked('layout')
    form.querySelectorAll<HTMLElement>('[data-when]').forEach((s) => { s.hidden = s.dataset.when !== layout })
    form.querySelectorAll<HTMLElement>('[data-when-shape]').forEach((s) => { s.hidden = s.dataset.whenShape !== checked('shape') })
    paletteColors.hidden = el<HTMLSelectElement>('palette').value !== 'custom'
    greensColor.hidden = el<HTMLSelectElement>('greens').value !== 'custom'
    for (const out of form.querySelectorAll('output')) out.value = (out.previousElementSibling as HTMLInputElement).value
    showCode()
  }

  function source(): string {
    const o = read()
    if (tab === 'react') return reactSnippet(o)
    if (tab === 'static') return staticSnippet(o, { width: box.clientWidth, height: box.clientHeight })
    return jsSnippet(o)
  }
  function showCode() { code.innerHTML = highlight(source()) }

  el('seed').value = newSeed()
  sync()
  const handle = bloom(box, { ...read(), grow: 'visible' })

  // update() only changes what it's given, so a dropped option (corners back to default, flowers cleared) is passed explicitly
  const apply = () => { sync(); handle.update(read()) }
  form.addEventListener('input', apply)
  form.addEventListener('change', apply)

  document.getElementById('shuffle')!.addEventListener('click', () => { el('seed').value = newSeed(); apply() })
  document.getElementById('regrow')!.addEventListener('click', () => handle.regrow())
  document.getElementById('clear-flowers')!.addEventListener('click', () => {
    all('flower').forEach((i) => { i.checked = false })
    apply()
  })

  for (const t of document.querySelectorAll<HTMLButtonElement>('.tabs [role=tab]')) {
    t.addEventListener('click', () => {
      tab = t.dataset.tab as Tab
      document.querySelectorAll('.tabs [role=tab]').forEach((x) => x.setAttribute('aria-selected', String(x === t)))
      showCode()
    })
  }
  const copyBtn = document.getElementById('copy-code')!
  copyBtn.addEventListener('click', () => copy(copyBtn, source()))

  // drag the corner to resize: bloom() watches the box and re-fits
  const grip = document.getElementById('handle')!
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    grip.setPointerCapture(e.pointerId)
    const start = { x: e.clientX, y: e.clientY, w: box.offsetWidth, h: box.offsetHeight }
    const move = (m: PointerEvent) => {
      box.style.width = `${Math.max(140, start.w + (m.clientX - start.x) * 2)}px`
      box.style.height = `${Math.max(90, start.h + (m.clientY - start.y) * 2)}px`
    }
    const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up) }
    grip.addEventListener('pointermove', move)
    grip.addEventListener('pointerup', up)
  })
  new ResizeObserver(() => { if (tab === 'static') showCode() }).observe(box)

  return {
    load(o) {
      write(o)
      apply()
      handle.regrow()
    },
    toggleFlower(kind, on) {
      const input = all('flower').find((i) => i.value === kind)
      if (input) input.checked = on
      apply()
    },
  }
}
