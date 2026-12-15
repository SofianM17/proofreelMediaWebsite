import { defineConfig, devices } from '@playwright/test';

// Tests run against the built site (`npm run build` first), served by `astro preview`.
// Set CHROME_PATH to use a locally installed Chrome instead of Playwright's Chromium.
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4321',
    launchOptions,
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    {
      name: 'reduced-motion',
      use: { ...devices['Pixel 7'], launchOptions, contextOptions: { reducedMotion: 'reduce' } },
    },
  ],
  webServer: {
    // --ignore-lock keeps the server in the foreground so Playwright can manage it.
    command: 'npx astro preview --port 4321 --ignore-lock',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
