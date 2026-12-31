import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  // Bildvergleich (E-334): ein Bild je Ansicht, für jeden Rechner dasselbe.
  // Der Standard 0,2 übersieht leicht verschobene Grautöne.
  expect: { toHaveScreenshot: { threshold: 0.05 } },
  snapshotPathTemplate: 'tests/e2e/looks/{projectName}/{arg}{ext}',
  use: {
    baseURL: 'http://localhost:4173/Workout-Builder/',
    trace: 'off',
    launchOptions: {
      env: { ...process.env, FONTCONFIG_FILE: resolve('tests/e2e/fonts.conf') },
      // Lokal vorinstallierter Browser (z. B. in Claude-Sitzungen); in der CI installiert Playwright selbst.
      ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    },
  },
  projects: [
    { name: 'handy', use: { ...devices['Pixel 7'] } },
    { name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    // Die CI baut in einem eigenen Schritt davor: Geprüft wird genau der Build, der danach veröffentlicht wird (E-247).
    command: `${process.env.CI ? '' : 'npm run build && '}npm run preview -- --port 4173 --strictPort`,
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
