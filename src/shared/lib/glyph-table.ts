/** [advance width, SVG path data] in font units; y points down, origin on the baseline. */
export type Glyph = [number, string];

export interface GlyphTable {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  glyphs: Record<string, Glyph>;
  /** Raised "case" forms of punctuation, used next to capitals and figures. */
  alternates: Record<string, Glyph>;
  /** Characters that switch a neighbouring punctuation mark to its alternate. */
  alternateTriggers: string;
  /** Two characters -> kerning adjustment in font units. */
  kerning: Record<string, number>;
}
