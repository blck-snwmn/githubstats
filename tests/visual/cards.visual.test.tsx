import { Resvg } from "@resvg/resvg-js";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { loadInterFonts } from "../../src/shared/lib/font-loader";
import { generateSVG } from "../../src/shared/lib/svg-generator";
import { CARD_HEIGHT, CARD_WIDTH, cards } from "./cards";

// Renders each card with fixed data and compares it with a committed baseline.
// Run `pnpm test:visual:update` to accept a change on purpose.
const BASELINE_DIR = join(import.meta.dirname, "__baselines__");
const DIFF_DIR = join(import.meta.dirname, "__diff__");
const UPDATE = process.env.UPDATE_VISUAL_BASELINES === "1";
const SCALE = 2;

function toPng(svg: string): PNG {
  const rendered = new Resvg(svg, {
    fitTo: { mode: "zoom", value: SCALE },
    font: { loadSystemFonts: false },
  }).render();
  return PNG.sync.read(rendered.asPng());
}

rmSync(DIFF_DIR, { recursive: true, force: true });

describe("card visuals", () => {
  it.each(cards)("$name matches its baseline", async ({ name, element }) => {
    const svg = await generateSVG(element, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      fonts: await loadInterFonts(),
    });
    const actual = toPng(svg);
    const baselinePath = join(BASELINE_DIR, `${name}.png`);

    if (UPDATE || !existsSync(baselinePath)) {
      mkdirSync(BASELINE_DIR, { recursive: true });
      writeFileSync(baselinePath, PNG.sync.write(actual));
      if (!UPDATE) {
        throw new Error(`No baseline for ${name}; wrote one. Review and commit it.`);
      }
      return;
    }

    const expected = PNG.sync.read(readFileSync(baselinePath));
    expect([actual.width, actual.height]).toEqual([expected.width, expected.height]);

    const diff = new PNG({ width: expected.width, height: expected.height });
    const mismatched = pixelmatch(
      expected.data,
      actual.data,
      diff.data,
      expected.width,
      expected.height,
      { threshold: 0.1 },
    );

    if (mismatched > 0) {
      mkdirSync(DIFF_DIR, { recursive: true });
      writeFileSync(join(DIFF_DIR, `${name}.actual.png`), PNG.sync.write(actual));
      writeFileSync(join(DIFF_DIR, `${name}.diff.png`), PNG.sync.write(diff));
      writeFileSync(join(DIFF_DIR, `${name}.svg`), svg);
    }
    expect(mismatched, `${name}: ${mismatched} pixels differ, see tests/visual/__diff__`).toBe(0);
  });
});
