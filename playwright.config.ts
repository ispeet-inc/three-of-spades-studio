import { defineConfig } from "@playwright/test";

const url = `http://127.0.0.1:${process.env.E2E_PORT ?? 4173}`;

export default defineConfig({
  testDir: "e2e",
  // Not *.test.ts or *.spec.ts, so vitest does not pick these up
  testMatch: "*.e2e.ts",
  timeout: 300_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL: url,
    // A phone held sideways
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    actionTimeout: 10_000,
    trace: "retain-on-failure",
  },
  // Tests the production build, as players get it
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${new URL(url).port} --strictPort`,
    url,
    timeout: 120_000,
  },
});
