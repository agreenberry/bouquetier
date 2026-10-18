import type { RefObject } from 'react'
import { freshSeed, rngFrom } from '../lib/rng'
import { generateBouquet } from '../lib/generate'
import type { GenerateOptions } from '../lib/types'

type Props = {
  options: GenerateOptions
  reduceMotion: boolean
  onPick: (seed: string) => void
  stageRef: RefObject<HTMLElement | null>
}

export function SisterThumbs({ options, reduceMotion, onPick, stageRef }: Props) {
  const rr = rngFrom(options.seed + '/sisters')
  const sisters = Array.from({ length: 6 }, () => freshSeed(rr.r))

  return (
    <section className="sisters" aria-label="Sister posies">
      <p className="lbl">Six more from the same rules · choose one to bring it forward</p>
      <div className="thumbs" id="thumbs">
        {sisters.map((s) => {
          const g = generateBouquet({ ...options, seed: s })
          return (
            <button
              key={s}
              type="button"
              className="thumb"
              data-seed={s}
              aria-label={`Use bouquet ${s}`}
              onClick={() => {
                onPick(s)
                stageRef.current?.scrollIntoView({
                  behavior: reduceMotion ? 'auto' : 'smooth',
                  block: 'nearest',
                })
              }}
            >
              <span dangerouslySetInnerHTML={{ __html: g.svg }} />
              <span>{s}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
