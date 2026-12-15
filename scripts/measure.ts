import { execSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { transformSync } from 'esbuild'
import { library } from '../src/art/library.ts'
import { plant } from '../src/planter/plant.ts'
import { toSVG } from '../src/static.ts'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')

// always build first: measuring a stale dist/ would report the wrong numbers
execSync('npm run build', { cwd: root, stdio: 'inherit' })

const gz = (s: string | Buffer) => gzipSync(s, { level: 9 }).length
const read = (f: string) => readFileSync(resolve(dist, f), 'utf8')
// Budgets: the up-front script is bloom() alone; the planter loads with the art, which it can't plant without.
// vite's library mode keeps whitespace, so measure what a consumer's minifier would ship
const minified = (f: string) => transformSync(read(f), { minify: true, format: 'esm', target: 'es2023' }).code
const kb = (n: number) => (n / 1024).toFixed(2) + ' KB'

// Static (non-dynamic) imports of a built chunk
const staticImports = (src: string) => [...src.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+)["']/g)].map((m) => m[1])
const dynamicImports = (src: string) => [...src.matchAll(/import\(\s*["']\.\/([^"']+)["']\s*\)/g)].map((m) => m[1])

const jsFiles = new Set<string>(['index.js'])
const queue = ['index.js']
while (queue.length) {
  const f = queue.pop()!
  for (const dep of staticImports(read(f))) if (!jsFiles.has(dep)) { jsFiles.add(dep); queue.push(dep) }
}
const artFiles = new Set<string>()
for (const f of jsFiles) for (const d of dynamicImports(read(f))) artFiles.add(d)
for (const a of artFiles) jsFiles.delete(a)
// and whatever only the lazy chunks import (a bundler runtime helper, say) loads with them
for (const q = [...artFiles]; q.length;) for (const d of staticImports(read(q.pop()!))) if (!jsFiles.has(d) && !artFiles.has(d)) { artFiles.add(d); q.push(d) }

const sizes = [...jsFiles].map((f) => ({ f, gz: gz(minified(f)) })).sort((a, b) => b.gz - a.gz)
const jsGz = sizes.reduce((n, s) => n + s.gz, 0)
// the lazy load is the art (library-*.js) and the planter that comes with it (the engine chunk and its imports)
const isArt = (f: string) => /^library-/.test(f)
const artGz = [...artFiles].filter(isArt).reduce((n, f) => n + gz(minified(f)), 0)
const lazyJsGz = [...artFiles].filter((f) => !isArt(f)).reduce((n, f) => n + gz(minified(f)), 0)

// the frame's own DOM: the <svg>, its <clipPath> and the body, but not the shared symbols or the stylesheet
const count = (svg: string) => (svg.replace(/<symbol\b[\s\S]*?<\/symbol>/g, '').replace(/<style>[\s\S]*?<\/style>/, '').match(/<(?:path|use|g|svg|clipPath)\b/g) ?? []).length
const FIXED = 'measure-1'
const elements = count(toSVG({ seed: FIXED }, { width: 800, height: 500 }))
const maxOf = (o: { greenery?: number }) => { let m = 0; for (let i = 0; i < 20; i++) m = Math.max(m, count(toSVG({ seed: `measure-${i}`, ...o }, { width: 800, height: 500 }))); return m }
const maxElements = maxOf({}), maxLush = maxOf({ greenery: 1 }), maxBare = maxOf({ greenery: 0 })

const times: number[] = []
for (let i = 0; i < 5; i++) plant({ seed: `warm-${i}` }, { width: 800, height: 500 }, library.meta)
for (let i = 0; i < 50; i++) {
  const t = performance.now()
  plant({ seed: `time-${i}` }, { width: 800, height: 500 }, library.meta)
  times.push(performance.now() - t)
}
times.sort((a, b) => a - b)
const median = (times[24] + times[25]) / 2

const rows: [string, string, string, boolean][] = [
  ['up-front JS (min+gz)', kb(jsGz), '<= 4 KB', jsGz <= 4 * 1024],
  ['planter, loaded with the art', kb(lazyJsGz), '<= 15 KB', lazyJsGz <= 15 * 1024],
  ['art library (min+gz)', kb(artGz), '<= 100 KB', artGz <= 100 * 1024],
  ['DOM elements, 800x500 d.5', `${elements} (max of 20 seeds: ${maxElements})`, '<= 400', elements <= 400 && maxElements <= 400],
  ['DOM elements, greenery 1', `max of 20 seeds: ${maxLush}`, '<= 440', maxLush <= 440],
  ['DOM elements, greenery 0', `max of 20 seeds: ${maxBare}`, `<= ${maxElements}`, maxBare <= maxElements],
  ['plant() median of 50', median.toFixed(2) + ' ms', '<= 10 ms', median <= 10],
]
const w = [Math.max(...rows.map((r) => r[0].length)), Math.max(...rows.map((r) => r[1].length)), 9]
const line = (a: string, b: string, c: string, d: string) => `${a.padEnd(w[0])}  ${b.padEnd(w[1])}  ${c.padEnd(w[2])}  ${d}`
console.log(line('what', 'measured', 'budget', ''))
for (const [a, b, c, ok] of rows) console.log(line(a, b, c, ok ? 'ok' : 'FAIL'))

if (rows.some((r) => !r[3])) {
  console.log('\nJS files counted (gz):')
  for (const s of sizes) console.log(`  ${s.f.padEnd(28)} ${kb(s.gz)}`)
  console.log('lazy chunk(s):', [...artFiles].join(', ') || '(none found)', ' other files in dist:', readdirSync(dist).filter((f) => f.endsWith('.js')).join(', '))
  process.exit(1)
}
