import { defineConfig } from "@playwright/test";

// Only what needs a real browser. Everything else is in tests/ and src/.
export default defineConfig({
  testDir: "e2e",
  // One window at a time, and few restarts: starting Chrome again and again
  // makes macOS report crashes.
  workers: 1,
  maxFailures: 2,
  timeout: 10_000,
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
