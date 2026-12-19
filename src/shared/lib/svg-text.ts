// Lays text out as SVG <path> elements from the build-time glyph table,
// so cards can be built without a font parser or layout engine at runtime.

import { glyphTable } from "./glyph-table.generated";
import type { Glyph, GlyphTable } from "./glyph-table";

export type TextWeight = keyof typeof glyphTable;

export interface TextStyle {
  size: number;
  weight: TextWeight;
}

const ELLIPSIS = "\u2026";

function table(weight: TextWeight): GlyphTable {
  return glyphTable[weight];
}

/** Rounds to one decimal place, the precision Satori writes path data with. */
function round1(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.codePointAt(0)};`);
}

/**
 * Width of a character that is not in the table. It is drawn with <text>, so the
 * viewer's font decides its real width; this is only used to place what follows.
 */
function fallbackAdvance(font: GlyphTable): number {
  return font.glyphs["0"][0];
}

const LOWERCASE = /^[a-z]$/;

/**
 * Picks the glyph for each character. Inter raises some punctuation next to
 * capitals and figures; like its contextual-alternates rule, a mark switches
 * when the nearest other characters on both sides are not lowercase and at
 * least one of them is a trigger (runs of such marks are looked through).
 */
function resolveGlyphs(chars: string[], font: GlyphTable): (Glyph | undefined)[] {
  const isMark = (char: string | undefined) => char !== undefined && char in font.alternates;
  return chars.map((char, index) => {
    if (!isMark(char)) {
      return font.glyphs[char];
    }
    let before = index - 1;
    while (isMark(chars[before])) before--;
    let after = index + 1;
    while (isMark(chars[after])) after++;
    const neighbours = [chars[before], chars[after]].filter((c) => c !== undefined);
    const useAlternate =
      neighbours.every((c) => !LOWERCASE.test(c)) &&
      neighbours.some((c) => font.alternateTriggers.includes(c));
    return useAlternate ? font.alternates[char] : font.glyphs[char];
  });
}

interface PlacedGlyph {
  char: string;
  glyph: Glyph | undefined;
  /** Advance in font units, kerning with the next character included. */
  advance: number;
}

function layout(text: string, font: GlyphTable): PlacedGlyph[] {
  const chars = Array.from(text);
  const glyphs = resolveGlyphs(chars, font);
  return chars.map((char, index) => {
    const next = chars[index + 1];
    const kerning = next === undefined ? 0 : (font.kerning[char + next] ?? 0);
    return {
      char,
      glyph: glyphs[index],
      advance: (glyphs[index]?.[0] ?? fallbackAdvance(font)) + kerning,
    };
  });
}

/** Width of the text in pixels. */
export function measureText(text: string, style: TextStyle): number {
  const font = table(style.weight);
  const units = layout(text, font).reduce((sum, placed) => sum + placed.advance, 0);
  return (units * style.size) / font.unitsPerEm;
}

/** Distance from the top of a line box to the baseline, as Satori places it. */
export function baselineOffset(style: TextStyle): number {
  const font = table(style.weight);
  return Math.round((font.ascender * style.size) / font.unitsPerEm);
}

/** Height of a line box with `line-height: normal`, rounded as Satori lays it out. */
export function lineHeight(style: TextStyle): number {
  const font = table(style.weight);
  return Math.round(((font.ascender - font.descender) * style.size) / font.unitsPerEm);
}

/** Shortens the text with an ellipsis so that it fits in maxWidth pixels. */
export function truncateText(text: string, maxWidth: number, style: TextStyle): string {
  if (measureText(text, style) <= maxWidth) {
    return text;
  }
  const chars = Array.from(text);
  while (chars.length > 0) {
    chars.pop();
    const candidate = chars.join("").trimEnd() + ELLIPSIS;
    if (measureText(candidate, style) <= maxWidth) {
      return candidate;
    }
  }
  return ELLIPSIS;
}

interface ParsedPath {
  /** Command letters and separators that come before each number, plus the tail. */
  separators: string[];
  numbers: number[];
}

const parsedPaths = new Map<string, ParsedPath>();

/** Splits glyph path data once into numbers and the text between them. */
function parsePath(pathData: string): ParsedPath {
  let parsed = parsedPaths.get(pathData);
  if (!parsed) {
    const separators: string[] = [];
    const numbers: number[] = [];
    let last = 0;
    for (const match of pathData.matchAll(/-?\d+(?:\.\d+)?/g)) {
      separators.push(pathData.slice(last, match.index));
      numbers.push(Number(match[0]));
      last = match.index + match[0].length;
    }
    separators.push(pathData.slice(last));
    parsed = { separators, numbers };
    parsedPaths.set(pathData, parsed);
  }
  return parsed;
}

function transformPath(pathData: string, scale: number, x: number, y: number): string {
  const { separators, numbers } = parsePath(pathData);
  let out = "";
  for (let i = 0; i < numbers.length; i++) {
    out += separators[i] + round1(numbers[i] * scale + (i % 2 === 0 ? x : y));
  }
  return out + separators[numbers.length];
}

/**
 * Renders text as one <path> (plus a <text> for each character missing from
 * the table), with its left edge at x and its baseline at y.
 */
export function renderText(
  text: string,
  x: number,
  y: number,
  style: TextStyle & { fill: string },
): string {
  const font = table(style.weight);
  const scale = style.size / font.unitsPerEm;

  let cursor = x;
  let pathData = "";
  let fallback = "";
  for (const { char, glyph, advance } of layout(text, font)) {
    if (glyph) {
      pathData += transformPath(glyph[1], scale, cursor, y);
    } else if (char.trim() !== "") {
      fallback += `<text x="${round1(cursor)}" y="${round1(y)}" fill="${style.fill}" font-family="Inter, sans-serif" font-size="${style.size}" font-weight="${style.weight}">${escapeXml(char)}</text>`;
    }
    cursor += advance * scale;
  }

  return (pathData ? `<path fill="${style.fill}" d="${pathData}"/>` : "") + fallback;
}
