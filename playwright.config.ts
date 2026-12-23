import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 8_000,
  expect: { timeout: 2_500 },
  use: {
    baseURL: "http://localhost:4322",
    channel: "chrome",
    headless: false,
    actionTimeout: 2_500,
    // Only the offline test needs it, and it hides requests from the others.
    serviceWorkers: "block",
  },
  webServer: {
    command: "pnpm build && pnpm preview --port 4322 --ignore-lock",
    url: "http://localhost:4322",
  },
});
