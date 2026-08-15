import { defineConfig } from "@playwright/test";

/**
 * Procura ESS — Playwright E2E configuration
 *
 * Run commands:
 *   pnpm e2e              → API-level tests only  (works in all shell environments)
 *   pnpm e2e:browser      → Browser UI tests      (requires working Chromium)
 *   pnpm e2e:all          → Everything
 *   pnpm e2e:ui           → Interactive Playwright UI
 *   pnpm e2e:debug <file> → Headed + slow-motion for step debugging
 *
 * Browser tests are tagged @browser and excluded from the default run.
 * In the Replit/NixOS environment the Playwright-downloaded Chromium cannot
 * find its system library dependencies (libglib-2.0.so.0 etc.) when
 * launched from a shell.  Browser tests are exercised separately via the
 * Playwright testing subagent which runs inside Replit's own browser
 * infrastructure — see e2e/README.md for details.
 *
 * workers: 1 keeps tests sequential so they share the dev DB without
 * race conditions.  Screenshots and traces are captured only on failure.
 */
export default defineConfig({
  testDir: "./e2e/tests",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  outputDir: "./e2e/test-results",

  reporter: [
    ["list"],
    ["html", { outputFolder: "e2e/playwright-report", open: "never" }],
  ],

  workers: 1,
  timeout: 45_000,

  use: {
    baseURL: "http://localhost:80",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    ignoreHTTPSErrors: true,
  },
});
