import { defineConfig, devices } from "@playwright/test";

// Runs against the demo-mode server (no Supabase env) unless E2E_BASE_URL points at a live deployment.
const base = process.env.E2E_BASE_URL ?? "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180_000,
  expect: { timeout: 10_000 },
  use: { baseURL: base, ...devices["Pixel 7"], hasTouch: false, isMobile: false, channel: process.env.PW_CHANNEL ?? undefined, trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run start -- -p 3100", url: base, reuseExistingServer: true, timeout: 120_000 },
});
