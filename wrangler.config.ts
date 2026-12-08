import { defineWranglerConfig, type WranglerConfig } from "wrangler/experimental-config";

export const wranglerConfig = {
  alias: {
    harfbuzzjs: "./src/shared/lib/harfbuzz-worker.ts",
    "harfbuzzjs/dist/harfbuzz.js": "./node_modules/harfbuzzjs/dist/harfbuzz.js",
  },
  define: {
    "process.versions.node": "undefined",
    "self.location.href": '"https://worker.invalid/"',
  },
  rules: [{ type: "Data", globs: ["**/*.woff"], fallthrough: true }],
  types: {
    generate: false,
  },
  assetsDirectory: "./public",
} satisfies WranglerConfig;

export default defineWranglerConfig(({ mode }) => ({
  ...wranglerConfig,
  minify: mode === "production",
}));
