import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  test: {
    // Only the unit tests; the browser tests are Playwright's. The server
    // functions under `api/` are tested here too: retrieval is where most of
    // the thinking is, and it is all pure.
    include: ["src/**/*.test.ts", "api/**/*.test.ts"],
    environment: "node",
  },
});
