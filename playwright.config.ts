import { defineConfig } from "@playwright/test";

const PORT = 3419;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `rm -f data/test.db* && next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    // Tests never touch the learner's real progress.
    env: { DATABASE_URL: "file:data/test.db" },
  },
});
