/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for School Management System UI.
 *
 * Assumes the Angular dev server is running on http://localhost:4200
 * with the proxy to the API backend already configured.
 *
 * Run:
 *   npx playwright test              # all tests
 *   npx playwright test --grep @smoke # smoke only
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: 2,
  reporter: process.env['CI'] ? 'html' : 'list',
  timeout: 30_000,

  use: {
    baseURL: 'http://localhost:4200',
    serviceWorkers: 'block',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-smoke',
      use: { ...devices['Pixel 5'] },
      grep: /@smoke/,
    },
  ],

  /* Start the Angular dev server automatically when running tests */
  webServer: {
    command: 'npx ng serve --port 4200',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
