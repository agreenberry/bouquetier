import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Library build: ESM only, three entries, the art library as its own chunk (dynamic import in src/bloom.ts).
export default defineConfig({
  publicDir: false,
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        static: resolve(import.meta.dirname, 'src/static.ts'),
        react: resolve(import.meta.dirname, 'src/react.tsx'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['react', 'react/jsx-runtime'],
      output: { entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js' },
    },
    minify: true,
    sourcemap: false,
  },
})
