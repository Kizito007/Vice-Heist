import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  workers: 2,
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 }, channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: false }
});
