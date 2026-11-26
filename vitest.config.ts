import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    env: { TZ: 'America/New_York' },
    setupFiles: ['./tests/setup.ts'],
  },
})
