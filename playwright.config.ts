import { defineConfig } from '@playwright/test'

const PORT = 4173
// Set CHROME_PATH to use a browser that is already installed.
const executablePath = process.env['CHROME_PATH']

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 860 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'small', use: { viewport: { width: 320, height: 640 }, hasTouch: true } },
  ],
  webServer: {
    command: 'node scripts/serve.mjs',
    port: PORT,
    reuseExistingServer: true,
  },
})
