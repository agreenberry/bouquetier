import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node', // tests/dom/** opt in with `// @vitest-environment happy-dom`
    exclude: ['tests/browser/**', 'node_modules/**'],
  },
})
