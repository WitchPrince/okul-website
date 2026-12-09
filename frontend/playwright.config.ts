import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./test",
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:4317",
    browserName: "chromium",
  },
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  webServer: {
    command: "node test/start-servers.mjs",
    url: "http://127.0.0.1:4317",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
