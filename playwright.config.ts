import { defineConfig, devices } from '@playwright/test';
import { API_PORT, API_URL, TEST_DATABASE_URL, WEB_PORT, WEB_URL } from './e2e/support/env.js';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  // Os cenários compartilham um banco recriado a cada execução; rodar em série deixa o estado previsível.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'api',
      testMatch: 'api/**/*.spec.ts',
      use: { baseURL: API_URL },
    },
    {
      name: 'ui',
      testMatch: 'ui/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: WEB_URL },
    },
  ],
  webServer: [
    {
      command: 'npm run start',
      url: `${API_URL}/health`,
      env: { PORT: String(API_PORT), DATABASE_URL: TEST_DATABASE_URL, PAYMENT_MOCK_LATENCY_MS: '300' },
      reuseExistingServer: false,
    },
    {
      // --bypass-lock: permite rodar os testes com o dev server do dia a dia aberto.
      command: 'npm run dev --prefix web -- --bypass-lock',
      url: WEB_URL,
      env: { WEB_PORT: String(WEB_PORT), API_URL },
      reuseExistingServer: false,
    },
  ],
});
