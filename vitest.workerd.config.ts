import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { woffDataPlugin } from "./tests/woff-data-plugin";

process.env.GITHUB_TOKEN ??= "test-token";

export default defineConfig({
  plugins: [
    cloudflareTest({
      config: true,
    }),
    woffDataPlugin(),
  ],
  test: {
    include: ["tests/workers/**/*.workerd.tsx"],
  },
});
