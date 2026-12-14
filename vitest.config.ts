import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node', // tests/dom/** opt in with `// @vitest-environment happy-dom`
    setupFiles: ['tests/setup.ts'], // registers the custom-shape parser, as bloom() and toSVG do
    exclude: ['tests/browser/**', 'node_modules/**'],
  },
})
