import { useEffect, useRef } from 'react'
import { boot } from './legacy/boot'
import markup from './legacy/markup.html?raw'
import './bouquetier.css'

export default function App() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || el.dataset.booted === '1') return
    el.innerHTML = markup
    el.dataset.booted = '1'
    boot()
  }, [])

  return <div ref={host} />
}
