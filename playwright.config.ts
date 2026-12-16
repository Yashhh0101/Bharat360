import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 180000,
  expect: { timeout: 25000 },
  use: {
    actionTimeout: 30000,
    navigationTimeout: 45000,
    channel: process.env.PW_CHANNEL || "chrome",
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3000",
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
    screenshot: "only-on-failure",
  },
});
