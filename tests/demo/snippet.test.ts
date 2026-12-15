import { jsSnippet, reactSnippet, staticSnippet, withoutDefaults } from '../../demo/snippet'

describe('withoutDefaults', () => {
  it('drops options left at their defaults', () => {
    expect(withoutDefaults({
      layout: 'frame', shape: 'rect', palette: 'meadow', greens: 'garden',
      density: 0.5, wildness: 0.4, greenery: 0.5, overlap: 20, reach: 110, size: 1, grow: 'visible', seed: 'a',
    })).toEqual({ seed: 'a' })
  })

  it('drops options that only apply to another layout', () => {
    expect(withoutDefaults({ layout: 'frame', corners: ['tr'], edge: 'top', symmetric: true })).toEqual({})
    expect(withoutDefaults({ layout: 'corners', corners: ['tr'], edge: 'top' })).toEqual({ layout: 'corners', corners: ['tr'] })
    expect(withoutDefaults({ layout: 'edge', edge: 'top', symmetric: true })).toEqual({ layout: 'edge', edge: 'top' })
    expect(withoutDefaults({ layout: 'crescent', symmetric: true })).toEqual({ layout: 'crescent', symmetric: true })
  })

  it('drops default corners and edge, and an empty flower list', () => {
    expect(withoutDefaults({ layout: 'corners', corners: ['tl', 'br'], flowers: [] })).toEqual({ layout: 'corners' })
    expect(withoutDefaults({ layout: 'edge', edge: 'bottom' })).toEqual({ layout: 'edge' })
  })

  it('keeps a custom palette', () => {
    expect(withoutDefaults({ palette: ['#fff', '#000'] })).toEqual({ palette: ['#fff', '#000'] })
  })
})

describe('jsSnippet', () => {
  it('is a bare call when everything is default', () => {
    expect(jsSnippet({})).toBe(`import { bloom } from 'bouquetier'\n\nbloom(document.querySelector('.card')!)\n`)
  })

  it('writes one option per line in a stable order', () => {
    expect(jsSnippet({ seed: 'meadow-417', palette: 'blush', layout: 'corners', corners: ['tl', 'br', 'tr'], density: 0.8 })).toBe(
      `import { bloom } from 'bouquetier'

bloom(document.querySelector('.card')!, {
  layout: 'corners',
  corners: ['tl', 'br', 'tr'],
  palette: 'blush',
  density: 0.8,
  seed: 'meadow-417',
})
`)
  })

  it('double-quotes strings with an apostrophe, and writes flower objects', () => {
    expect(jsSnippet({ flowers: [{ kind: 'rose', color: '#c0392b' }, "baby's breath"] })).toContain(
      `  flowers: [{ kind: 'rose', color: '#c0392b' }, "baby's breath"],\n`,
    )
  })
})

describe('reactSnippet', () => {
  it('writes strings as attributes and everything else in braces', () => {
    expect(reactSnippet({ layout: 'crescent', symmetric: true, reach: 80, palette: ['#fff'], seed: 'x' })).toBe(
      `import { Bloom } from 'bouquetier/react'

<Bloom
  layout="crescent"
  symmetric
  palette={['#fff']}
  reach={80}
  seed="x"
  className="card"
>
  …
</Bloom>
`)
  })

  it('is one line when everything is default', () => {
    expect(reactSnippet({})).toBe(`import { Bloom } from 'bouquetier/react'\n\n<Bloom className="card">…</Bloom>\n`)
  })
})

describe('staticSnippet', () => {
  it('passes the options and the box size', () => {
    expect(staticSnippet({ seed: 'x' }, { width: 480.4, height: 300 })).toBe(
      `import { toSVG } from 'bouquetier/static'

const svg = toSVG({
  seed: 'x',
}, { width: 480, height: 300 })
`)
    expect(staticSnippet({}, { width: 10, height: 20 })).toContain(`toSVG({}, { width: 10, height: 20 })`)
  })
})
