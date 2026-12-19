import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: "http://localhost:3000", ...((process.env.PLAYWRIGHT_CHANNEL || (process.platform === "win32" ? "msedge" : undefined)) ? {channel:process.env.PLAYWRIGHT_CHANNEL || "msedge"} : {}), ...devices["Desktop Chrome"] },
  webServer: { command: "npm run dev", url: "http://localhost:3000/login", reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
