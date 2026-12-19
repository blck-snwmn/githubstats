import { describe, expect, it } from "vitest";
import { glyphTable } from "./glyph-table.generated";
import { measureText, renderText, truncateText } from "./svg-text";

const LABEL = { size: 12, weight: 400 } as const;

/** Largest y in path data (y points down), i.e. the glyph's lowest point. */
function lowest(pathData: string): number {
  return Math.max(
    ...(pathData.match(/-?\d+(\.\d+)?/g) ?? []).filter((_, i) => i % 2 === 1).map(Number),
  );
}

describe("svg-text", () => {
  it("applies kerning from the table", () => {
    const font = glyphTable[700];
    const plain = ((font.glyphs.R[0] + font.glyphs.e[0]) * 16) / font.unitsPerEm;
    const kerned = plain + (font.kerning.Re * 16) / font.unitsPerEm;

    expect(font.kerning.Re).toBeLessThan(0);
    expect(measureText("Re", { size: 16, weight: 700 })).toBeCloseTo(kerned);
  });

  it("uses the raised plus signs in C++ but not after lowercase letters", () => {
    const font = glyphTable[400];
    const raised = font.alternates["+"];
    const plain = font.glyphs["+"];
    // The alternate sits higher, so its lowest point is above the plain one's.
    expect(lowest(raised[1])).toBeLessThan(lowest(plain[1]));

    const style = { ...LABEL, fill: "#fff" };
    const plusBottom = (text: string) =>
      lowest(renderText(text, 0, 0, style).split("M").at(-1) ?? "");
    expect(plusBottom("C++")).toBeLessThan(plusBottom("c++"));
  });

  it("draws every character of a language name as paths", () => {
    const svg = renderText("Visual Basic .NET", 10, 20, { ...LABEL, fill: "#c9d1d9" });

    expect(svg).toMatch(/^<path fill="#c9d1d9" d="M[^"]+"\/>$/);
  });

  it("falls back to <text> for characters missing from the table", () => {
    const svg = renderText("Go\u8a00\u8a9e", 0, 10, { ...LABEL, fill: "#fff" });

    expect(svg).toContain("<path");
    expect(svg).toContain(">\u8a00</text>");
    expect(svg).toContain(">\u8a9e</text>");
  });

  it("truncates with an ellipsis to fit the width", () => {
    const name = "Jupyter Notebook";
    const maxWidth = measureText(name, LABEL) - 10;
    const truncated = truncateText(name, maxWidth, LABEL);

    expect(truncated).toMatch(/\u2026$/);
    expect(measureText(truncated, LABEL)).toBeLessThanOrEqual(maxWidth);
    expect(truncateText("Go", 100, LABEL)).toBe("Go");
  });
});
