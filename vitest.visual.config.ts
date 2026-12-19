import { defineConfig } from "vitest/config";
import { woffDataPlugin } from "./tests/woff-data-plugin";

// Visual regression tests run in Node with Takumi's native binding.
export default defineConfig({
  plugins: [woffDataPlugin()],
  test: {
    environment: "node",
    include: ["tests/visual/**/*.visual.test.tsx"],
  },
});
