import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4178'
export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL, timezoneId: 'Asia/Kolkata' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 320, height: 700 } } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4178 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
