import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3100',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node apps/server/dist/main.js',
    url: 'http://127.0.0.1:3100/health',
    reuseExistingServer: !process.env.CI,
    env: {
      NODE_ENV: 'test',
      ENABLE_DEV_AUTH: '1',
      HOST: '127.0.0.1',
      PORT: '3100',
      PUBLIC_URL: 'http://127.0.0.1:3100',
      DATABASE_URL:
        process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5434/lairkeeper',
      BETTER_AUTH_SECRET: 'e2e-secret-change-me-at-least-32-chars-long',
      TABLE_COOKIE_SECRET: 'e2e-table-secret-change-me-32-chars',
    },
  },
});
