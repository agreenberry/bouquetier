import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { bloom, type BloomHandle } from './bloom.js'
import type { BloomOptions } from './types.js'

export type BloomProps = BloomOptions & {
  as?: keyof React.JSX.IntrinsicElements
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** Grows a frame around its own element. A thin wrapper over `bloom()`. */
export function Bloom(props: BloomProps) {
  const { as = 'div', className, style, children, ...options } = props
  const ref = useRef<HTMLElement>(null)
  const handle = useRef<BloomHandle | null>(null)
  const prev = useRef<BloomOptions>(options)
  const key = JSON.stringify(options)
  const applied = useRef('') // the options key the live frame was made or last updated with
  const latest = useRef(options)
  useEffect(() => { latest.current = options })

  // Re-bind when `as` changes: React creates a new element and the old handle points at a detached one.
  useEffect(() => {
    if (!ref.current) return
    handle.current = bloom(ref.current, latest.current)
    prev.current = latest.current
    applied.current = JSON.stringify(latest.current)
    return () => { handle.current?.destroy(); handle.current = null }
    // option changes are handled by the update effect below
  }, [as]) // oxlint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (key === applied.current) return // just made with these options (first mount, or an `as` change)
    const h = handle.current
    if (!h || !ref.current) return
    const next = latest.current
    const removed = Object.keys(prev.current).some((k) => (prev.current as Record<string, unknown>)[k] !== undefined && (next as Record<string, unknown>)[k] === undefined)
    prev.current = next
    applied.current = key
    if (removed) {
      // update() only merges, so a dropped prop can't be reverted in place: re-bloom
      // (without a user `seed` this grows a fresh garden)
      h.destroy()
      handle.current = bloom(ref.current, next)
    } else h.update(next)
  }, [key]) // oxlint-disable-line react-hooks/exhaustive-deps

  const Tag = as as 'div'
  return <Tag ref={ref as React.RefObject<HTMLDivElement>} className={className} style={style}>{children}</Tag>
}
