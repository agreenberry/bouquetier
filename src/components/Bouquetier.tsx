import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { GARLAND_SIZE, generateBouquet } from '../lib/generate'
import { closeLightbox, openLightbox } from '../lib/lightbox'
import type { BouquetierState, GarlandId, GenerateOptions, ShapeSize } from '../lib/types'
import { ColourBalance } from './ColourBalance'
import { Controls } from './Controls'
import { Method } from './Method'
import { Recipe } from './Recipe'
import { SisterThumbs } from './SisterThumbs'

function readSeedFromHash(): string {
  try {
    const h = decodeURIComponent(location.hash.slice(1))
    if (/^[a-z0-9-]{1,40}$/i.test(h)) return h
  } catch {
    /* ignore */
  }
  return 'larkspur-417'
}

const prefersReducedMotion = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

function drawingOptions(state: BouquetierState): GenerateOptions {
  const sized = state.shape === 'wreath' || state.shape === 'rectangle' ? state.sizes[state.shape] : null
  return {
    seed: state.seed,
    harmony: state.harmony,
    key: state.key,
    shape: state.shape,
    flush: state.flush,
    ...(sized ? { width: sized.width, height: sized.height } : {}),
  }
}

export function Bouquetier() {
  const [state, setState] = useState<BouquetierState>(() => ({
    seed: readSeedFromHash(),
    harmony: 'any',
    key: 'any',
    shape: 'posy',
    flush: 'full',
    animate: !prefersReducedMotion(),
    sizes: {
      wreath: { width: GARLAND_SIZE.wreath.width, height: GARLAND_SIZE.wreath.height },
      rectangle: {
        width: GARLAND_SIZE.rectangle.width,
        height: GARLAND_SIZE.rectangle.height,
      },
    },
  }))
  const [seedDraft, setSeedDraft] = useState(state.seed)
  const [playAnim, setPlayAnim] = useState(false)
  const [copied, setCopied] = useState('')
  const [svgFallback, setSvgFallback] = useState<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const reduce = prefersReducedMotion()

  const options = drawingOptions(state)
  const result = generateBouquet(options)

  const syncHash = useEffectEvent((seed: string) => {
    try {
      history.replaceState(null, '', '#' + seed)
    } catch {
      /* ignore */
    }
  })

  useEffect(() => {
    syncHash(state.seed)
  }, [state.seed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox(() => stageRef.current?.focus())
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function update(partial: Partial<BouquetierState>, animate = true) {
    if (partial.seed !== undefined) setSeedDraft(partial.seed)
    setState((s) => ({ ...s, ...partial }))
    setPlayAnim(animate)
  }

  function onSize(shape: GarlandId, size: ShapeSize) {
    setPlayAnim(false)
    setState((s) => ({ ...s, sizes: { ...s.sizes, [shape]: size } }))
  }

  function onSeedChange(raw: string) {
    const v = raw.trim().replace(/[^a-z0-9-]/gi, '-').slice(0, 40)
    if (v) update({ seed: v })
  }

  function copySvg() {
    navigator.clipboard
      .writeText(result.svg)
      .then(() => {
        setCopied('Copied. Paste it into Paper, Figma or a .svg file.')
        setSvgFallback(null)
      })
      .catch(() => {
        setSvgFallback(result.svg)
        setCopied('Copy was blocked here; the markup is selected below.')
      })
  }

  const stemCount = result.items.filter((i) => i.role !== 'greenery').length
  const greenCount = result.items.filter((i) => i.role === 'greenery').length

  return (
    <div className="wrap">
      <header>
        <h1>Bouquetier</h1>
        <span className="sub">arranged by rule, grown by chance</span>
        <p>
          Every bouquet is drawn from scratch: each petal, centre, stem and leaf is its own vector
          path in the meadow palette. Chance picks the forms and positions; the florist&apos;s rules
          below decide what is allowed.
        </p>
      </header>

      <div className="main">
        <div className="left">
          <figure className="stage" style={{ margin: 0 }}>
            <div
              id="stage"
              ref={stageRef}
              className={playAnim && state.animate ? 'anim' : ''}
              tabIndex={0}
              role="button"
              aria-label="Open the bouquet at full width"
              onClick={() => openLightbox(result.svg, () => stageRef.current?.focus())}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  openLightbox(result.svg, () => stageRef.current?.focus())
                }
              }}
              dangerouslySetInnerHTML={{ __html: result.svg }}
            />
            <figcaption className="caption">
              <span className="name" id="capName">
                {state.seed.replace('-', ' № ')}
              </span>
              <span className="meta" id="capMeta">
                {result.paths} separate paths · {stemCount} stems · {greenCount} greens
              </span>
            </figcaption>
          </figure>
          <ColourBalance scheme={result.S} shares={result.shares} />
          <SisterThumbs
            options={options}
            reduceMotion={reduce}
            stageRef={stageRef}
            onPick={(seed) => update({ seed })}
          />
        </div>

        <div className="panel">
          <Controls
            state={state}
            seedDraft={seedDraft}
            copied={copied}
            svgFallback={svgFallback}
            onSeedDraft={setSeedDraft}
            onSeedCommit={onSeedChange}
            onUpdate={update}
            onSize={onSize}
            onAnimateChange={(animate) => {
              setState((s) => ({ ...s, animate }))
              if (animate) setPlayAnim(true)
            }}
            onCopy={copySvg}
          />
          <Recipe
            scheme={result.S}
            tally={result.tally}
            recolour={result.recolour}
            checks={result.checks}
          />
        </div>
      </div>

      <Method checks={result.checks} />
    </div>
  )
}
