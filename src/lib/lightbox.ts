/**
 * Lightbox: click the bouquet to open it at window width; scroll, pinch or
 * double-click to zoom, drag to move; click outside it or Esc to close.
 */

type LightboxHandle = {
  box: HTMLDivElement
  onResize: () => void
}

let lb: LightboxHandle | null = null

export function openLightbox(svg: string, onClosed?: () => void): void {
  if (lb) return
  const box = document.createElement('div')
  box.className = 'lightbox'
  box.setAttribute('role', 'dialog')
  box.setAttribute('aria-label', 'Bouquet, zoomable')
  box.tabIndex = -1
  const pan = document.createElement('div')
  pan.className = 'pan'
  pan.innerHTML = svg
  const hint = document.createElement('div')
  hint.className = 'hint'
  hint.textContent = 'Scroll or pinch to zoom · drag to move · Esc to close'
  box.append(pan, hint)
  document.body.append(box)
  document.body.style.overflow = 'hidden'
  const W = () => innerWidth
  const baseH = () => pan.offsetHeight
  let s = 1
  let tx = 0
  let ty = 0
  pan.style.width = W() + 'px'
  const minS = () => Math.min(1, innerHeight / baseH())
  function clamp() {
    const w = W() * s
    const h = baseH() * s
    tx = w <= innerWidth ? (innerWidth - w) / 2 : Math.min(0, Math.max(innerWidth - w, tx))
    ty = h <= innerHeight ? (innerHeight - h) / 2 : Math.min(0, Math.max(innerHeight - h, ty))
    pan.style.transform = `translate(${tx}px,${ty}px) scale(${s})`
  }
  function zoomAt(ns: number, cx: number, cy: number) {
    ns = Math.max(minS(), Math.min(8, ns))
    tx = cx - ((cx - tx) * ns) / s
    ty = cy - ((cy - ty) * ns) / s
    s = ns
    clamp()
  }
  ty = (innerHeight - baseH()) / 2
  clamp()
  box.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomAt(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY)
    },
    { passive: false },
  )
  pan.addEventListener('dblclick', (e) => {
    zoomAt(s < 1.8 ? s * 2.5 : 1, e.clientX, e.clientY)
  })
  const pts = new Map<number, { x: number; y: number }>()
  let moved = 0
  let startDist = 0
  let startS = 1
  box.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = 0
    box.setPointerCapture(e.pointerId)
    pan.classList.add('drag')
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]
      startDist = Math.hypot(a.x - b.x, a.y - b.y)
      startS = s
    }
  })
  box.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId)
    if (!p) return
    if (pts.size === 1) {
      tx += e.clientX - p.x
      ty += e.clientY - p.y
      moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y)
      p.x = e.clientX
      p.y = e.clientY
      clamp()
    } else {
      p.x = e.clientX
      p.y = e.clientY
      const [a, b] = [...pts.values()]
      moved += 10
      zoomAt(
        (startS * Math.hypot(a.x - b.x, a.y - b.y)) / startDist,
        (a.x + b.x) / 2,
        (a.y + b.y) / 2,
      )
    }
  })
  const up = (e: PointerEvent) => {
    const wasTap = pts.size === 1 && moved < 5
    pts.delete(e.pointerId)
    pan.classList.remove('drag')
    if (wasTap && !pan.contains(e.target as Node)) closeLightbox(onClosed)
  }
  box.addEventListener('pointerup', up)
  box.addEventListener('pointercancel', (e) => {
    pts.delete(e.pointerId)
    pan.classList.remove('drag')
  })
  const onResize = () => {
    pan.style.width = W() + 'px'
    clamp()
  }
  addEventListener('resize', onResize)
  lb = { box, onResize }
  box.focus()
  requestAnimationFrame(() => hint.classList.add('fade'))
}

export function closeLightbox(onClosed?: () => void): void {
  if (!lb) return
  removeEventListener('resize', lb.onResize)
  lb.box.remove()
  lb = null
  document.body.style.overflow = ''
  onClosed?.()
}

export function isLightboxOpen(): boolean {
  return lb !== null
}
