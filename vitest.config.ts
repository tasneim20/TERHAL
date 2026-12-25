import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  test: {
    // Only the unit tests; the browser tests are Playwright's.
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
