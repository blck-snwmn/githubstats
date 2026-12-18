import { describe, expect, it } from "vitest";
import { renderLanguageStatsSVG } from "./language-stats-svg";

const languages = [
  { language: "TypeScript", value: 95, percentage: 39.1 },
  { language: "Go", value: 80, percentage: 32.9 },
  { language: "Rust", value: 31, percentage: 12.8 },
  { language: "Python", value: 20, percentage: 8.2 },
  { language: "HTML", value: 11, percentage: 4.5 },
  { language: "Shell", value: 6, percentage: 2.5 },
  { language: "Ruby", value: 1, percentage: 0.4 },
];

describe("renderLanguageStatsSVG", () => {
  it("renders a 400x200 card", () => {
    const svg = renderLanguageStatsSVG(languages);

    expect(svg).toMatch(/^<svg width="400" height="200" viewBox="0 0 400 200"/);
    expect(svg).toMatch(/<\/svg>$/);
  });

  it("draws a bar segment and a dot for each of the top 6 languages", () => {
    const svg = renderLanguageStatsSVG(languages);

    expect(svg.match(/<rect /g)).toHaveLength(6);
    expect(svg.match(/<circle /g)).toHaveLength(6);
    expect(svg).toContain('fill="#3178c6"'); // TypeScript
    expect(svg).not.toContain('fill="#701516"'); // Ruby is 7th
  });

  it("places segments on whole pixels with a 1px gap", () => {
    const svg = renderLanguageStatsSVG(languages);
    const xs = [...svg.matchAll(/<rect x="(\d+)" y="44" width="(\d+)"/g)].map((m) => [
      Number(m[1]),
      Number(m[2]),
    ]);

    expect(xs[0][0]).toBe(21);
    for (let i = 1; i < xs.length; i++) {
      expect(xs[i][0] - (xs[i - 1][0] + xs[i - 1][1])).toBeGreaterThanOrEqual(0);
      expect(xs[i][0] - (xs[i - 1][0] + xs[i - 1][1])).toBeLessThanOrEqual(2);
    }
  });

  it("renders an empty card when there is no data", () => {
    const svg = renderLanguageStatsSVG([]);

    expect(svg).toContain("<svg");
    expect(svg).not.toContain("<circle");
  });
});
