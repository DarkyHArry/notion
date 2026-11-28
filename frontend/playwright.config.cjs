const { defineConfig } = require('@playwright/test');
const path = require('node:path');

module.exports = defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: { baseURL: 'http://localhost:3100', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  reporter: [['list'], ['json', { outputFile: '../test-results/browser.json' }]],
  webServer: [
    {
      command: 'node server.js', cwd: path.resolve(__dirname, '../backend'),
      url: 'http://localhost:8181/users/account', reuseExistingServer: false,
      env: { PORT: '8181', FRONTEND_URL: 'http://localhost:3100', JWT_KEY: 'browser-tests-only-secret', JSON_DB_PATH: path.resolve(__dirname, '../test-results/browser-db.json'), NODE_ENV: 'test' },
    },
    {
      command: 'node node_modules/next/dist/bin/next dev -p 3100',
      url: 'http://localhost:3100', reuseExistingServer: false, timeout: 120000,
      env: { NEXT_PUBLIC_API: 'http://localhost:8181' },
    },
  ],
});
