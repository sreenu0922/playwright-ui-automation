import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  retries: 1,
  reporter: [
    ['list'],
    ['junit', { outputFile: 'results/junit-results.xml' }],
    ['allure-playwright'],
    ['html', { open: 'never' }]
  ],
  use: {
    
    baseURL: "https://the-internet.herokuapp.com",
    
    headless: false,
    viewport: { width: 1366, height: 768 },
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'on-first-retry',
    acceptDownloads: true,
    launchOptions: {
      args: [
        '--ignore-certificate-errors',
        '--auto-select-certificate-for-urls=https://www.saucedemo.com/'
      ]
    }
  },
  projects: [
    {
      name: 'chrome',
      use: { browserName: 'chromium', channel: 'chrome' }
    }
  ]
});
