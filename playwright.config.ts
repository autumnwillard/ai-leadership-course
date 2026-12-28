import { defineConfig } from "@playwright/test";

// PW_PORT lets parallel worktrees run the suite side by side.
const PORT = Number(process.env.PW_PORT ?? 3419);
// PW_BUILT=1 tests an existing `next build` instead of the dev server, which is much faster.
const SERVER = process.env.PW_BUILT ? "start" : "dev";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `rm -f data/test.db* && next ${SERVER} -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    // Tests never touch the learner's real progress.
    env: { DATABASE_URL: "file:data/test.db" },
  },
});
