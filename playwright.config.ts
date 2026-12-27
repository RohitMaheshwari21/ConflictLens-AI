import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3272",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3272",
    url: "http://127.0.0.1:3272",
    timeout: 90000,
  },
});
