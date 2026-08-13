import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globals: false,
    testTimeout: 15_000,
    hookTimeout: 10_000,
    // Suppress pino output during tests
    silent: false,
    reporters: ["verbose"],
  },
});
