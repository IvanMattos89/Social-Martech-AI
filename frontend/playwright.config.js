import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: './e2e', workers: 1, retries: 0,
  use: {baseURL:'http://127.0.0.1:5173', headless:true},
  webServer: {command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173', url:'http://127.0.0.1:5173/dashboard/', timeout:30000},
});
