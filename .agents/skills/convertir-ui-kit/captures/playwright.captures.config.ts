import { defineConfig } from '@playwright/test';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import configAccessibilite from '../../../../playwright.accessibilite.config.js';

const dossierCaptures = dirname(fileURLToPath(import.meta.url));
const racineDuDepot = resolve(dossierCaptures, '../../../..');

export default defineConfig({
  ...configAccessibilite,
  testDir: dossierCaptures,
  testMatch: 'captures.playwright.ts',
  outputDir: resolve(racineDuDepot, 'test-results/captures-ui-kit'),
  globalSetup: undefined,
  globalTeardown: undefined,
  reporter: 'list',
  workers: 1,
  timeout: 120_000,
  webServer: {
    ...configAccessibilite.webServer!,
    cwd: racineDuDepot,
    timeout: 300_000,
  },
});
