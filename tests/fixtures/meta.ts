import type { ArtMeta, Role, View } from '../../src/types'

const slug = (k: string) => k.toLowerCase().replace(/'/g, '').replace(/ /g, '-')
const out: ArtMeta[] = []
const add = (kind: ArtMeta['kind'], role: Role, view: View, n: number, box: ArtMeta['box'], extra: Partial<ArtMeta> = {}) =>
  out.push({
    id: `bq-${slug(kind)}-${view}-${n}`,
    kind,
    role,
    view,
    box,
    center: [box[0] + box[2] / 2, box[1] + box[3] / 2],
    ...extra,
  })

const BLOOM_VIEWS: Record<string, View[]> = {
  tulip: ['side', 'three'],
  hyacinth: ['one'],
  snapdragon: ['one'],
}
const blooms = ['tulip', 'rose', 'peony', 'cosmos', 'anemone', 'daisy', 'sweet pea', 'hyacinth', 'snapdragon'] as const
for (const k of blooms) {
  for (const v of BLOOM_VIEWS[k] ?? (['side', 'three', 'top'] as View[])) {
    for (let n = 1; n <= 2; n++) {
      add(k, 'bloom', v, n, v === 'one' ? [-14, -70, 28, 70] : [-25, -50, 50, 50])
    }
  }
}

const LENGTHS = [50, 80, 120]
for (const k of ['fern', 'eucalyptus', 'olive', 'sprig', 'grass', 'tendril'] as const) {
  LENGTHS.forEach((len, i) => {
    for (let j = 0; j < 2; j++) add(k, 'greenery', 'one', i * 2 + j + 1, [-len / 6, -len, len / 3, len], { length: len })
  })
}
for (const k of ['larkspur', 'buds'] as const) {
  LENGTHS.forEach((len, i) => {
    for (let j = 0; j < 2; j++) add(k, 'filler', 'one', i * 2 + j + 1, [-len / 6, -len, len / 3, len], { length: len })
  })
}
for (let n = 1; n <= 2; n++) {
  add("queen anne's lace", 'filler', 'one', n, [-17, -34, 34, 34], { head: true })
  add("baby's breath", 'filler', 'one', n, [-30, -60, 60, 60], { head: true })
}
for (let n = 1; n <= 2; n++) {
  add('bed', 'bed', 'one', n, [-15, -21, 24, 25]) // like the real beds: a low mat growing out from its point
  add('fleck', 'fleck', 'one', n, [-3, -3, 6, 6])
  add('leaf', 'leaf', 'one', n, [-8, -34, 16, 34])
}

export const META: ArtMeta[] = out
