import { defineConfig } from "vitest/config";

// Unit tests live next to the code; tests/e2e is Playwright's.
export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: {
    include: ["lib/**/*.test.{ts,tsx}", "components/**/*.test.{ts,tsx}", "app/**/*.test.{ts,tsx}"],
    // Some toy tests play thousands of plans, which passes 5 s on a busy machine.
    testTimeout: 30_000,
    exclude: ["**/node_modules/**", ".claude/**"],
  },
});
