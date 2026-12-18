import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:45173";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  reporter: "line",
  use: {
    baseURL: url,
    channel: "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 45173 --strictPort",
    url,
  },
});
