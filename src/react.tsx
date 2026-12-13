import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { bloom, type BloomHandle } from './bloom'
import type { BloomOptions } from './types'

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
  const key = JSON.stringify(options)
  const first = useRef(true)

  useEffect(() => {
    if (!ref.current) return
    handle.current = bloom(ref.current, JSON.parse(key) as BloomOptions)
    return () => { handle.current?.destroy(); handle.current = null; first.current = true }
    // mount/unmount only; later option changes go through update() below
  }, []) // oxlint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (first.current) { first.current = false; return }
    handle.current?.update(JSON.parse(key) as BloomOptions)
  }, [key])

  return createElement(as, { ref, className, style }, children)
}
