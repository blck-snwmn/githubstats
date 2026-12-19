import { defineWranglerConfig, type WranglerConfig } from "wrangler/experimental-config";

export const wranglerConfig = {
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
