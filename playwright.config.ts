import { defineConfig, devices } from '@playwright/test'

const PORT = 4787

export default defineConfig({
  testDir: 'tests/browser',
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `npm run build:demo && npx vite preview --config vite.demo.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/bouquetier/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
