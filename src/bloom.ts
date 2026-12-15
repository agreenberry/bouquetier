import type { BloomOptions, Library, Piece, Size } from './types.js'
import type { Garden } from './planter/plant.js'

type Engine = typeof import('./engine.js')

export type BloomHandle = { regrow(): void; update(options: BloomOptions): void; destroy(): void }

type Loader = () => Promise<{ library: Library }>
let loader: Loader = () => import('./art/library.js')
let loaded: Promise<Library | null> | undefined
// the planter and renderer, which arrive with the art (see loadLibrary)
let E: Engine
let counter = 0
let warned = false
// per copy of the package, so two copies on one page never share a frame id (the sprite and style are shared on purpose)
const PREFIX = 'bq' + Math.random().toString(36).slice(2, 6)

const STYLE_ID = 'bq-style'
const SPRITE_ID = 'bq-sprite'
const SVG_NS = 'http://www.w3.org/2000/svg'

/** Tests only: swap the art loader and forget any memoised library. */
export function __setLibraryLoader(load: Loader): void {
  loader = load
  loaded = undefined
  warned = false
}

function warn(e: unknown): void {
  if (warned) return
  warned = true
  try { console.warn('[bouquetier]', e) } catch { /* nothing to do */ }
}

function loadLibrary(): Promise<Library | null> {
  // a failed import is forgotten, so the next bloom() tries again
  // the planter (with the custom-shape parser and the stylesheet) rides along with the art: none of it is
  // needed until the first frame is planted
  return (loaded ??= Promise.all([Promise.resolve().then(loader), import('./engine.js')])
    .then(([m, e]) => { E = e; return m.library })
    .catch((e) => { warn(e); loaded = undefined; return null }))
}

/** Inject the shared CSS and the hidden sprite once per page (checked by id, so a second copy of the package is harmless). */
function ensureShared(lib: Library): void {
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style')
    st.id = STYLE_ID
    st.textContent = E.TONE_CSS + E.GROW_CSS
    document.head.appendChild(st)
  }
  if (!document.getElementById(SPRITE_ID)) {
    const sp = document.createElementNS(SVG_NS, 'svg')
    sp.setAttribute('id', SPRITE_ID)
    sp.setAttribute('width', '0')
    sp.setAttribute('height', '0')
    sp.setAttribute('style', 'position:absolute')
    sp.setAttribute('aria-hidden', 'true')
    sp.innerHTML = `<defs>${lib.symbols}</defs>`
    document.body.appendChild(sp)
  }
}

/** The padding box, which the frame's svg fills; unlike getBoundingClientRect it ignores transforms (a scale(0) entrance). */
const sizeOf = (el: HTMLElement): Size => ({ width: el.clientWidth, height: el.clientHeight })

const now = () => performance.now()
/** How long a garden takes to grow in, ms: the last piece's delay plus the longest animation (.8s). */
const span = (g: Garden) => (g.pieces.reduce((m, p) => Math.max(m, p.delay), 0) + .8) * 1000

/** Move each piece so it keeps its distance from the nearest corner (or its proportional place if there are none). */
function replace(g: Garden, size: Size): Garden {
  const o = g.options
  const outline = E.outlineFor(o.shape, size)
  const oc = g.outline.corners, nc = outline.corners
  const oldLen = g.outline.length, newLen = outline.length
  const pieces: Piece[] = g.pieces.map((p) => {
    const s = p.anchor.s
    let s2: number
    if (oc.length && oc.length === nc.length) {
      let bi = 0, bd = Infinity
      oc.forEach((c, i) => {
        const raw = Math.abs(s - c.s)
        const d = Math.min(raw, oldLen - raw)
        if (d < bd) { bd = d; bi = i }
      })
      // signed offset along the outline, wrapped to (-len/2, len/2]
      let off = s - oc[bi].s
      if (off > oldLen / 2) off -= oldLen
      else if (off < -oldLen / 2) off += oldLen
      // stay on the same edge: never past the neighbouring corner of the new outline
      const gap = (a: number, b: number, len: number) => (((b - a) % len) + len) % len || len
      if (off >= 0) off = Math.min(off, gap(nc[bi].s, nc[(bi + 1) % nc.length].s, newLen) * 0.98)
      else off = Math.max(off, -gap(nc[(bi - 1 + nc.length) % nc.length].s, nc[bi].s, newLen) * 0.98)
      s2 = nc[bi].s + off
    } else {
      s2 = s * (newLen / oldLen)
    }
    const a = g.outline.at(s), b = outline.at(s2)
    return { ...p, x: p.x + b.x - a.x, y: p.y + b.y - a.y, anchor: { ...p.anchor, s: s2 } }
  })
  return { pieces, outline, options: o, size }
}

export function bloom(el: HTMLElement, options?: BloomOptions): BloomHandle {
  const handle: BloomHandle = { regrow() {}, update() {}, destroy() {} }
  try {
    if (typeof document === 'undefined' || !el || el.nodeType !== 1) return handle

    const id = PREFIX + ++counter
    // each option warning once per bloom(), not on every re-plant
    const said = new Set<string>()
    const say = (m: string) => { if (!said.has(m)) { said.add(m); try { console.warn(m) } catch { /* nothing to do */ } } }
    let opts: BloomOptions = { ...options }
    let dead = false
    let lib: Library | null = null
    let svg: SVGSVGElement | null = null
    let garden: Garden | null = null
    let plantedLen = 0
    let seen: Size = { width: -1, height: -1 }
    let ro: ResizeObserver | undefined
    let io: IntersectionObserver | undefined
    let grownAt = -1 // when the growth animation started (performance.now()), -1 = not growing

    const guard = (fn: () => void) => { try { fn() } catch (e) { warn(e) } }

    /** `restart`: (re)start the growth clock; otherwise a redraw mid-growth carries on where it was. */
    const draw = (g: Garden, animate: boolean, restart = false) => {
      if (!svg || !lib) return
      const wait = waiting()
      if (restart) grownAt = animate && !wait ? now() : -1
      const shift = animate && !wait && grownAt >= 0 ? (now() - grownAt) / 1000 : 0
      const { defs, body } = E.renderGarden(g, lib.meta, { id, animate, shift })
      svg.innerHTML = defs + body
      svg.setAttribute('class', classes(animate, waiting()))
      svg.setAttribute('viewBox', `0 0 ${g.size.width} ${g.size.height}`)
    }
    const classes = (animate: boolean, wait: boolean) => 'bq-frame' + (animate ? ' bq-grow' : '') + (wait ? ' bq-wait' : '')

    const grow = (): boolean | 'visible' => opts.grow ?? 'visible'
    const waiting = () => !!svg && svg.classList.contains('bq-wait')
    /** Waiting to be seen, or still growing in: a redraw now keeps the animation. */
    const growing = () => waiting() || (!!garden && grownAt >= 0 && now() < grownAt + span(garden))

    /** Set up or tear down the visibility wait to match the current `grow` option. */
    const syncGrow = () => {
      if (!svg) return
      io?.disconnect(); io = undefined
      if (grow() === 'visible' && typeof IntersectionObserver !== 'undefined') {
        svg.classList.add('bq-wait')
        io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            svg?.classList.remove('bq-wait')
            grownAt = now()
            io?.disconnect()
            io = undefined
          }
        }, { threshold: 0.1 })
        io.observe(svg)
      } else svg.classList.remove('bq-wait')
    }

    const clear = () => { garden = null; plantedLen = 0; if (svg) svg.innerHTML = '' }
    const replant = (size: Size) => {
      if (!lib) return
      ensureShared(lib)
      garden = E.plant(opts, size, lib.meta, say)
      plantedLen = garden.outline.length
      // keep the seed that was resolved so re-plants stay identical
      opts = { ...opts, seed: garden.options.seed }
    }

    const ensureSvg = () => {
      if (svg) return
      svg = document.createElementNS(SVG_NS, 'svg')
      svg.setAttribute('class', classes(grow() !== false, false))
      svg.setAttribute('aria-hidden', 'true')
      svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none')
      el.appendChild(svg)
      const pos = getComputedStyle(el).position
      if (pos === 'static' || pos === '') el.style.position = 'relative'
      syncGrow()
    }

    const mount = (animate: boolean) => {
      if (!lib) return
      const size = sizeOf(el)
      seen = size
      if (!(size.width > 0) || !(size.height > 0)) { clear(); return }
      ensureSvg()
      replant(size)
      draw(garden!, animate && grow() !== false, true)
    }

    const onResize = () => guard(() => {
      if (dead || !lib) return
      const size = sizeOf(el)
      if (Math.abs(size.width - seen.width) < 0.5 && Math.abs(size.height - seen.height) < 0.5) return
      if (!garden) { mount(true); return }
      seen = size
      if (!(size.width > 0) || !(size.height > 0)) { clear(); return }
      ensureShared(lib)
      const len = E.outlineFor(garden.options.shape, size).length
      if (Math.abs(len - plantedLen) / plantedLen > 0.4) replant(size)
      else garden = replace(garden, size)
      draw(garden!, growing())
    })

    handle.regrow = () => guard(() => {
      if (dead || !lib || !garden) return
      ensureShared(lib)
      draw(garden, true, true)
    })
    handle.update = (o) => guard(() => {
      if (dead) return
      const before = grow()
      for (const [k, v] of Object.entries(o ?? {})) if (v !== undefined) (opts as Record<string, unknown>)[k] = v
      opts = { ...opts }
      if (!lib) return
      if (grow() !== before) syncGrow()
      const size = sizeOf(el)
      seen = size
      if (!(size.width > 0) || !(size.height > 0)) { clear(); return }
      ensureSvg()
      replant(size)
      if (garden) draw(garden, growing())
    })
    handle.destroy = () => {
      dead = true
      ro?.disconnect(); ro = undefined
      io?.disconnect(); io = undefined
      // position is deliberately not restored: the page may have adapted its layout to it since
      svg?.remove(); svg = null; garden = null
    }

    loadLibrary().then((l) => {
      if (dead || !l) return
      guard(() => {
        lib = l
        ensureShared(l)
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(onResize)
          ro.observe(el)
        }
        mount(true)
      })
    })
  } catch (e) { warn(e) }
  return handle
}
