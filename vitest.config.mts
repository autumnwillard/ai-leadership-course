import { defineConfig } from "vitest/config";

// Unit tests live next to the code; tests/e2e is Playwright's.
export default defineConfig({
  test: {
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules/**", "tests/e2e/**", ".next/**"],
  },
});
