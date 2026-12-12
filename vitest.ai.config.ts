import path from "node:path";
import { defineConfig } from "vitest/config";

/** The AI benchmark only (npm run ai:benchmark). Never part of npm test: it is billed. */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    include: ["tests/ai/**/*.run.ts"],
    environment: "node",
    testTimeout: 30 * 60_000,
  },
});
