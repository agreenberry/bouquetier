import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const KEEP = resolve(import.meta.dirname, 'keep.json')

/** POST /keep with { keep: [...] } writes studio/keep.json. Dev only. */
function keepEndpoint(): Plugin {
  return {
    name: 'studio-keep',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/keep') return next()
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
        let body = ''
        req.on('data', c => (body += c))
        req.on('end', () => {
          try {
            const { keep } = JSON.parse(body)
            if (!Array.isArray(keep)) throw new Error('keep must be an array')
            writeFileSync(KEEP, JSON.stringify({ keep }, null, 2) + '\n')
            res.statusCode = 204
          } catch {
            res.statusCode = 400
          }
          res.end()
        })
      })
    },
  }
}

export default defineConfig({
  root: import.meta.dirname,
  plugins: [keepEndpoint()],
  server: { fs: { allow: [resolve(import.meta.dirname, '..')] } },
})
