import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 45000,
  expect: { timeout: 4500 },
  use: {
    viewport: { width: 1440, height: 900 },
    baseURL: "http://127.0.0.1:4173/office/",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
  },
  webServer: {
    command: "pnpm preview --base /office/ --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:4173/office/",
    reuseExistingServer: true,
  },
});
