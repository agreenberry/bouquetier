import { BLOOMS, HARMONIES } from '../lib/colour'
import { FLUSH, GARLAND_SIZE, SHAPES } from '../lib/generate'
import { freshSeed } from '../lib/rng'
import type { BouquetierState, GarlandId, ShapeSize } from '../lib/types'
import { ChipGroup } from './ChipGroup'
import { FocalFlowers } from './FocalFlowers'
import { SizeSliders } from './SizeSliders'

type Props = {
  state: BouquetierState
  seedDraft: string
  copied: string
  svgFallback: string | null
  onSeedDraft: (value: string) => void
  onSeedCommit: (raw: string) => void
  onUpdate: (partial: Partial<BouquetierState>, animate?: boolean) => void
  onSize: (shape: GarlandId, size: ShapeSize) => void
  onAnimateChange: (animate: boolean) => void
  onCopy: () => void
  primaryFocal: string
}

export function Controls({
  state,
  seedDraft,
  copied,
  svgFallback,
  onSeedDraft,
  onSeedCommit,
  onUpdate,
  onSize,
  onAnimateChange,
  onCopy,
  primaryFocal,
}: Props) {
  return (
    <section className="box" aria-label="Controls">
      <div className="seedrow">
        <input
          id="seed"
          aria-label="Seed"
          spellCheck={false}
          value={seedDraft}
          onChange={(e) => onSeedDraft(e.target.value)}
          onBlur={(e) => onSeedCommit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSeedCommit((e.target as HTMLInputElement).value)
          }}
        />
        <button
          type="button"
          className="primary"
          id="again"
          onClick={() => onUpdate({ seed: freshSeed() })}
        >
          Draw another
        </button>
        <button type="button" id="copy" onClick={onCopy}>
          Copy SVG
        </button>
      </div>
      <span className="copied" id="copied" role="status">
        {copied}
      </span>
      {svgFallback !== null ? (
        <textarea
          id="svgout"
          aria-label="SVG markup"
          value={svgFallback}
          readOnly
          ref={(el) => el?.select()}
        />
      ) : (
        <textarea id="svgout" hidden aria-label="SVG markup" />
      )}
      <ChipGroup
        id="harmony"
        legend="Colour harmony"
        value={state.harmony}
        options={Object.entries(HARMONIES)}
        onChange={(harmony) => onUpdate({ harmony })}
      />
      <ChipGroup
        id="key"
        legend="Key colour (focal flower)"
        value={state.key}
        options={[
          ['any', 'Any'],
          ...BLOOMS.map((b) => [b.id, b.name, b.hex] as [string, string, string]),
        ]}
        onChange={(key) => onUpdate({ key })}
      />
      <FocalFlowers
        primary={primaryFocal}
        selected={state.focalMix ?? []}
        onChange={(focalMix) => onUpdate({ focalMix })}
      />
      <ChipGroup
        id="shape"
        legend="Shape"
        value={state.shape}
        options={Object.entries(SHAPES).map(([k, v]) => [k, (v as { label: string }).label])}
        onChange={(shape) => onUpdate({ shape })}
      />
      {state.shape === 'wreath' || state.shape === 'rectangle' ? (
        <SizeSliders
          key={state.shape}
          shape={state.shape}
          width={state.sizes[state.shape].width}
          height={state.sizes[state.shape].height}
          min={GARLAND_SIZE[state.shape].min}
          max={GARLAND_SIZE[state.shape].max}
          onChange={onSize}
        />
      ) : null}
      <ChipGroup
        id="flush"
        legend="Flush"
        value={state.flush}
        options={Object.entries(FLUSH).map(([k, v]) => [k, (v as { label: string }).label])}
        onChange={(flush) => onUpdate({ flush })}
      />
      <label className="toggle">
        <input
          type="checkbox"
          id="animate"
          checked={state.animate}
          onChange={(e) => onAnimateChange(e.target.checked)}
        />{' '}
        Grow it in (stems draw, then blooms open)
      </label>
    </section>
  )
}
