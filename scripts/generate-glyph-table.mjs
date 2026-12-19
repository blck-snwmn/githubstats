// Generates src/shared/lib/glyph-table.generated.ts from the bundled Inter fonts.
//
// The table holds, for each weight, the outline (SVG path data in font units,
// y axis pointing down, origin on the baseline) and the advance width of every
// printable ASCII character plus the ellipsis, and the kerning between them.
// HarfBuzz (the shaper Satori uses) produces both, so text laid out from the
// table lands where Satori would put it. At runtime the cards only read the table.
//
// Usage: pnpm run glyphs        (write the table)
//        pnpm run glyphs:check  (fail if the committed table is out of date)

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const require = createRequire(import.meta.url);
const hb = await require("harfbuzzjs");
const OUTPUT = new URL("../src/shared/lib/glyph-table.generated.ts", import.meta.url);

// Satori picks the nearest loaded weight, and font-loader.ts loads 400 and 700 only.
const WEIGHTS = [400, 700];
const CHARS = [
  ...Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => String.fromCodePoint(0x20 + i)),
  "\u2026",
];

/** Converts a WOFF 1.0 file to the plain SFNT that HarfBuzz reads. */
function woffToSfnt(woff) {
  const numTables = woff.readUInt16BE(12);
  const tables = Array.from({ length: numTables }, (_, i) => {
    const entry = 44 + i * 20;
    const offset = woff.readUInt32BE(entry + 4);
    const compLength = woff.readUInt32BE(entry + 8);
    const origLength = woff.readUInt32BE(entry + 12);
    const raw = woff.subarray(offset, offset + compLength);
    return {
      tag: woff.readUInt32BE(entry),
      checksum: woff.readUInt32BE(entry + 16),
      data: compLength < origLength ? inflateSync(raw) : raw,
    };
  });

  const headerSize = 12 + numTables * 16;
  const size = tables.reduce((sum, t) => sum + Math.ceil(t.data.length / 4) * 4, headerSize);
  const sfnt = Buffer.alloc(size);
  const searchRange = 2 ** Math.floor(Math.log2(numTables)) * 16;
  sfnt.writeUInt32BE(woff.readUInt32BE(4), 0);
  sfnt.writeUInt16BE(numTables, 4);
  sfnt.writeUInt16BE(searchRange, 6);
  sfnt.writeUInt16BE(Math.floor(Math.log2(numTables)), 8);
  sfnt.writeUInt16BE(numTables * 16 - searchRange, 10);

  let offset = headerSize;
  tables.forEach((table, i) => {
    const entry = 12 + i * 16;
    sfnt.writeUInt32BE(table.tag, entry);
    sfnt.writeUInt32BE(table.checksum, entry + 4);
    sfnt.writeUInt32BE(offset, entry + 8);
    sfnt.writeUInt32BE(table.data.length, entry + 12);
    table.data.copy(sfnt, offset);
    offset += Math.ceil(table.data.length / 4) * 4;
  });
  return sfnt;
}

function shape(font, text) {
  const buffer = hb.createBuffer();
  try {
    buffer.addText(text);
    buffer.guessSegmentProperties();
    hb.shape(font, buffer);
    return buffer.json();
  } finally {
    buffer.destroy();
  }
}

/** HarfBuzz draws with the y axis up; flip it so the path can be placed on a baseline. */
function toPathData(hbPath) {
  return hbPath.replace(/([MLQCZ])([^MLQCZ]*)/g, (_, command, args) => {
    const numbers = args.match(/-?\d+(?:\.\d+)?/g) ?? [];
    const flipped = numbers.map((n, i) => (i % 2 === 1 ? -Number(n) : Number(n)));
    return command + flipped.join(" ");
  });
}

function glyphAdvance(font, glyphId) {
  return font.glyphHAdvance(glyphId);
}

function readUInt16(sfnt, tag, at) {
  const numTables = sfnt.readUInt16BE(4);
  for (let i = 0; i < numTables; i++) {
    const entry = 12 + i * 16;
    if (sfnt.toString("latin1", entry, entry + 4) === tag) {
      return sfnt.readUInt16BE(sfnt.readUInt32BE(entry + 8) + at);
    }
  }
  throw new Error(`Table ${tag} not found`);
}

function buildWeight(weight) {
  const path = require.resolve(`@fontsource/inter/files/inter-latin-${weight}-normal.woff`);
  const sfnt = woffToSfnt(readFileSync(path));
  const blob = hb.createBlob(sfnt);
  const face = hb.createFace(blob, 0);
  const font = hb.createFont(face);
  const unitsPerEm = face.upem;
  font.setScale(unitsPerEm, unitsPerEm);

  try {
    const glyphIds = {};
    const glyphs = {};
    for (const char of CHARS) {
      const [glyph] = shape(font, char);
      if (glyph.g === 0) {
        throw new Error(`Inter ${weight} has no glyph for U+${char.codePointAt(0).toString(16)}`);
      }
      glyphIds[char] = glyph.g;
      glyphs[char] = [glyph.ax, toPathData(font.glyphToPath(glyph.g))];
    }

    // Inter's contextual alternates swap some punctuation for a raised "case" form
    // next to capitals and figures (e.g. the plus signs in "C++"). Record each
    // alternate and which neighbours trigger it; svg-text.ts applies the rule.
    const glyphById = new Map(Object.entries(glyphIds).map(([char, id]) => [id, char]));
    const alternates = {};
    const triggers = new Set();
    const kerning = {};
    for (const left of CHARS) {
      for (const right of CHARS) {
        const shaped = shape(font, left + right);
        if (shaped.length !== 2) {
          continue; // ligatures such as "->" are drawn as separate glyphs
        }
        shaped.forEach((glyph, index) => {
          const char = index === 0 ? left : right;
          if (glyph.g !== glyphIds[char]) {
            alternates[char] ??= [glyphAdvance(font, glyph.g), toPathData(font.glyphToPath(glyph.g))];
            triggers.add(index === 0 ? right : left);
          }
        });
        const first = shaped[0];
        const nominal = glyphById.has(first.g) ? glyphs[left][0] : alternates[left][0];
        const value = first.ax - nominal;
        if (value !== 0) {
          kerning[left + right] = value;
        }
      }
    }

    return {
      unitsPerEm,
      // hhea ascender / descender, which Satori uses for line-height: normal.
      ascender: readUInt16(sfnt, "hhea", 4),
      descender: readUInt16(sfnt, "hhea", 6) - 0x10000,
      glyphs,
      alternates,
      alternateTriggers: [...triggers].toSorted((a, b) => a.localeCompare(b, "en")).join(""),
      kerning,
    };
  } finally {
    font.destroy();
    face.destroy();
    blob.destroy();
  }
}

const table = Object.fromEntries(WEIGHTS.map((weight) => [weight, buildWeight(weight)]));
const source = `// Generated by scripts/generate-glyph-table.mjs from @fontsource/inter. Do not edit.
import type { GlyphTable } from "./glyph-table";

export const glyphTable: Record<400 | 700, GlyphTable> = ${JSON.stringify(table)};
`;

/** Writes the source formatted with oxfmt, so `pnpm run fmt` leaves it unchanged. */
function writeFormatted(path, content) {
  writeFileSync(path, content);
  execFileSync("oxfmt", ["--write", path], { stdio: "ignore" });
}

const outputPath = fileURLToPath(OUTPUT);
if (process.argv.includes("--check")) {
  const dir = mkdtempSync(join(tmpdir(), "glyph-table-"));
  try {
    const fresh = join(dir, "glyph-table.generated.ts");
    writeFormatted(fresh, source);
    if (readFileSync(fresh, "utf8") !== readFileSync(outputPath, "utf8")) {
      console.error("glyph-table.generated.ts is out of date. Run `pnpm run glyphs`.");
      process.exit(1);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.info("glyph-table.generated.ts is up to date.");
} else {
  writeFormatted(outputPath, source);
  console.info(`Wrote ${outputPath} (${readFileSync(outputPath).length} bytes)`);
}
