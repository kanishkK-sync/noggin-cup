import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5193',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    ...(process.env.ALL_ENGINES
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          {
            name: 'webkit',
            expect: { timeout: 12000 },
            timeout: 60000,
            use: { ...devices['Desktop Safari'] },
          },
        ]
      : []),
  ],
  globalSetup: './tools/test-server.mjs',
});
