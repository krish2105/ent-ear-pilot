import { defineConfig } from '@playwright/test'

const chrome = (...args: string[]) => ({ channel: 'chrome', launchOptions: { args } })

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 40_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 6,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' }, actionTimeout: 6_000 },
  projects: [
    { name: 'explorer', testIgnore: /no-3d|speed/, use: chrome('--use-angle=metal', '--enable-gpu') },
    { name: 'no-3d', testMatch: /no-3d/, use: chrome('--disable-3d-apis') },
    // Run alone with: SPEED=1 npx playwright test --project speed --workers 1
    ...(process.env.SPEED ? [{ name: 'speed', testMatch: /speed/, use: chrome('--use-angle=metal', '--enable-gpu') }] : []),
  ],
  webServer: { command: 'npx vite preview --port 4173 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
})
