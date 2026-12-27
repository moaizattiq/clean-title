import { defineConfig, devices } from "@playwright/test";

// Runs against the live site by default. For local work: BASE_URL=http://localhost:3000 npm run test:e2e
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL: process.env.BASE_URL ?? "https://clean-title.vercel.app", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  ],
});
