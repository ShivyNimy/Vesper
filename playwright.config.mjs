import { defineConfig } from '@playwright/test';
import chromium from '@sparticuz/chromium';
import { inflate } from './node_modules/@sparticuz/chromium/build/lambdafs.js';
import { delimiter, join } from 'node:path';

// The npm-distributed browser avoids a separate browser-download host.
const libs = await inflate('node_modules/@sparticuz/chromium/bin/al2023.tar.br');
process.env.LD_LIBRARY_PATH = [join(libs, 'lib'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(delimiter);
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    viewport: { width: 1280, height: 900 },
    launchOptions: {
      executablePath: await chromium.executablePath(),
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
      // Test real popup behavior rather than Playwright's popup-blocking bypass.
      ignoreDefaultArgs: ['--disable-popup-blocking'],
    },
  },
  webServer: {
    command: 'npm run dev -- --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: !process.env.CI,
  },
});
