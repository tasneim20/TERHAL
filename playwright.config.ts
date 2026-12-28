import { defineConfig, devices } from "@playwright/test";

// Where a machine already carries a browser, point at it rather than
// downloading a second copy.
const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    locale: "ar",
    trace: "on-first-retry",
    launchOptions: { executablePath },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
    // A phone-sized Chromium: the layout is what is under test, not Safari.
    {
      name: "phone",
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
        launchOptions: { executablePath },
      },
    },
  ],
  webServer: {
    command: "npm run dev",
    // The browser tests stand in for every outside service themselves, so the
    // app is run the way it is deployed: with its own `/api` routes configured.
    // Unconfigured, it would quietly skip the paths those tests are about.
    env: { VITE_API_BASE_URL: "/api" },
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
