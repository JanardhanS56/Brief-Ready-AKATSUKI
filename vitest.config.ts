import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@data": fileURLToPath(new URL("./data", import.meta.url)),
    },
  },
  test: {
    pool: "threads",
    isolate: true,
    include: [
      "src/**/*.test.ts",
      "data/**/*.test.ts",
      "scripts/**/*.test.ts",
      "eval/**/*.test.ts",
    ],
  },
});
