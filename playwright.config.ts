// End-to-end tests: the built app, driven in a real browser the way a child or grown-up would use it.
// `npm run test:e2e` builds the app, serves it and runs e2e/*.spec.ts. See e2e/README.md.
import { defineConfig, devices } from "@playwright/test";

const PORT = 4273;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  timeout: 120_000, // a lesson plays its animation in real time (about 35 s)
  expect: { timeout: 10_000 },
  reporter: CI ? [["github"], ["list"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}/`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    locale: "en-GB",
    timezoneId: "Europe/London",
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        // For machines with their own Chromium, where `npx playwright install` isn't possible.
        launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined },
      },
    },
    // Children mostly use Pip on an iPad.
    { name: "ipad", use: { ...devices["iPad (gen 11)"] } },
  ],
  webServer: {
    command: `npx vite build --mode e2e --outDir dist-e2e --logLevel warn && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
