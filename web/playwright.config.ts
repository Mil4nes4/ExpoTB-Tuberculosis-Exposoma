import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  retries: 0,
  timeout: 60_000,
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    {
      name: "Chromium",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    { name: "Móvil", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: "corepack pnpm@10.11.0 start",
    url: process.env.BASE_URL ?? "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
