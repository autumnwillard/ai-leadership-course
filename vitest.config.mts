import { defineConfig } from "vitest/config";

// Unit tests live next to the code; tests/e2e is Playwright's.
export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: {
    include: ["lib/**/*.test.{ts,tsx}", "components/**/*.test.{ts,tsx}", "app/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", ".claude/**"],
  },
});
