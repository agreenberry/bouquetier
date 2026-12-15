import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// The demo page for GitHub Pages (served at /bouquetier/).
export default defineConfig({
  root: resolve(import.meta.dirname, 'demo'),
  base: '/bouquetier/',
  publicDir: resolve(import.meta.dirname, 'public'),
  // the art library chunk is ~570 KB raw (~90 KB gzipped), shared by every frame and the flower gallery
  build: { outDir: resolve(import.meta.dirname, 'dist-demo'), emptyOutDir: true, chunkSizeWarningLimit: 700 },
})
