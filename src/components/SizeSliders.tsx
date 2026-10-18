import { useRef, useState } from 'react'
import type { GarlandId, ShapeSize } from '../lib/types'

const DEBOUNCE_MS = 150

type Props = {
  shape: GarlandId
  width: number
  height: number
  min: number
  max: number
  onChange: (shape: GarlandId, size: ShapeSize) => void
}

export function SizeSliders({ shape, width, height, min, max, onChange }: Props) {
  const [size, setSize] = useState({ width, height })
  const sizeRef = useRef(size)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function setAxis(axis: 'width' | 'height', value: number) {
    const next = { ...sizeRef.current, [axis]: value }
    sizeRef.current = next
    setSize(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange(shape, next), DEBOUNCE_MS)
  }

  return (
    <fieldset className="sizes">
      <legend>Outline</legend>
      <SizeSlider
        label="Width"
        value={size.width}
        min={min}
        max={max}
        onValue={(value) => setAxis('width', value)}
      />
      <SizeSlider
        label="Height"
        value={size.height}
        min={min}
        max={max}
        onValue={(value) => setAxis('height', value)}
      />
    </fieldset>
  )
}

function SizeSlider({
  label,
  value,
  min,
  max,
  onValue,
}: {
  label: string
  value: number
  min: number
  max: number
  onValue: (value: number) => void
}) {
  const id = `outline-${label.toLowerCase()}`
  return (
    <label className="size" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onValue(Number(e.target.value))}
      />
      <output htmlFor={id}>{value}</output>
    </label>
  )
}
