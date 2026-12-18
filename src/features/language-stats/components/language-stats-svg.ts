// Builds the "Repositories by Language" card as an SVG string by hand.
// Positions mirror the layout Satori produced for the former JSX version
// (400x200 card, 1px border, 16px/20px padding), and text is drawn from the
// build-time glyph table, so no layout engine or font parser runs per request.

import type { LanguageData } from "../../../types/language";
import { colors } from "../../../shared/lib/colors";
import { getLanguageColor } from "../../../shared/lib/language-colors";
import {
  baselineOffset,
  lineHeight,
  measureText,
  renderText,
  truncateText,
  type TextStyle,
} from "../../../shared/lib/svg-text";

const WIDTH = 400;
const HEIGHT = 200;
const CONTENT_LEFT = 21; // 1px border + 20px padding
const CONTENT_TOP = 17; // 1px border + 16px padding
const CONTENT_WIDTH = WIDTH - CONTENT_LEFT * 2;

const TITLE: TextStyle = { size: 16, weight: 700 };
const LABEL: TextStyle = { size: 12, weight: 400 };

const BAR_HEIGHT = 8;
const BAR_RADIUS = 4;
const BAR_SEGMENT_GAP = 1;
const BAR_BACKGROUND = "#30363d";

const ITEM_WIDTH = CONTENT_WIDTH * 0.48;
const ITEM_PADDING = 4;
const ITEM_GAP = 8;
const DOT_SIZE = 10;
const ITEM_CHILD_GAP = 8;

/** Snaps a box to whole pixels the way Yoga does: round both edges, not the width. */
function snap(start: number, size: number): [number, number] {
  const left = Math.round(start);
  return [left, Math.round(start + size) - left];
}

function roundedRectPath(x: number, y: number, width: number, height: number, r: number) {
  return `M${x + r},${y} h${width - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${height - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${width - 2 * r} a${r},${r} 0 0 1 -${r},-${r} v-${height - 2 * r} a${r},${r} 0 0 1 ${r},-${r}`;
}

function renderCard(body: string): string {
  return [
    `<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">`,
    `<path fill="${colors.background.primary}" d="${roundedRectPath(0, 0, WIDTH, HEIGHT, 8)}"/>`,
    `<path fill="none" stroke="rgba(255, 255, 255, 0.25)" d="${roundedRectPath(0.5, 0.5, WIDTH - 1, HEIGHT - 1, 7.5)}"/>`,
    body,
    "</svg>",
  ].join("");
}

function renderProgressBar(languages: LanguageData[], top: number): string {
  const clipId = "language-bar-clip";
  const barPath = roundedRectPath(CONTENT_LEFT, top, CONTENT_WIDTH, BAR_HEIGHT, BAR_RADIUS);

  let start = CONTENT_LEFT;
  const segments = languages.map((lang, index) => {
    if (index > 0) {
      start += BAR_SEGMENT_GAP;
    }
    const width = (lang.percentage / 100) * CONTENT_WIDTH;
    const [x, w] = snap(start, width);
    start += width;
    return `<rect x="${x}" y="${top}" width="${w}" height="${BAR_HEIGHT}" fill="${getLanguageColor(lang.language)}"/>`;
  });

  return [
    `<clipPath id="${clipId}"><path d="${barPath}"/></clipPath>`,
    `<path fill="${BAR_BACKGROUND}" d="${barPath}"/>`,
    `<g clip-path="url(#${clipId})">${segments.join("")}</g>`,
  ].join("");
}

function renderLanguageItem(lang: LanguageData, index: number, gridTop: number): string {
  const textHeight = lineHeight(LABEL);
  const itemHeight = ITEM_PADDING * 2 + Math.max(textHeight, DOT_SIZE);
  const column = index % 2;
  const row = Math.floor(index / 2);
  const itemLeft = CONTENT_LEFT + column * (ITEM_WIDTH + ITEM_GAP);
  const itemTop = gridTop + row * (itemHeight + ITEM_GAP);
  const innerLeft = itemLeft + ITEM_PADDING;
  const innerRight = itemLeft + ITEM_WIDTH - ITEM_PADDING;
  const textTop = itemTop + ITEM_PADDING;
  const baseline = textTop + baselineOffset(LABEL);
  const color = getLanguageColor(lang.language);

  const dotX = Math.round(innerLeft);
  const dotY = Math.round(textTop + (textHeight - DOT_SIZE) / 2);
  const dot = `<circle cx="${dotX + DOT_SIZE / 2}" cy="${dotY + DOT_SIZE / 2}" r="${DOT_SIZE / 2}" fill="${color}"/>`;

  // The percentage sits at the right edge; the name takes the space left between.
  const percentage = `${lang.percentage.toFixed(1)}%`;
  const percentageWidth = measureText(percentage, LABEL);
  const percentageX = Math.round(innerRight - percentageWidth);
  const nameX = Math.round(innerLeft + DOT_SIZE + ITEM_CHILD_GAP);
  const nameMaxWidth = innerRight - percentageWidth - ITEM_CHILD_GAP - nameX;
  const name = truncateText(lang.language, nameMaxWidth, LABEL);

  return [
    dot,
    renderText(name, nameX, baseline, { ...LABEL, fill: colors.text.primary }),
    renderText(percentage, percentageX, baseline, { ...LABEL, fill: colors.text.secondary }),
  ].join("");
}

export function renderLanguageStatsSVG(languages: LanguageData[]): string {
  const topLanguages = languages.slice(0, 6);

  const titleBottom = CONTENT_TOP + lineHeight(TITLE);
  const barTop = titleBottom + 8; // title margin-bottom
  const gridTop = barTop + BAR_HEIGHT + 20; // grid margin-top

  const title = renderText(
    "Repositories by Language",
    CONTENT_LEFT,
    CONTENT_TOP + baselineOffset(TITLE),
    { ...TITLE, fill: colors.text.accent },
  );

  return renderCard(
    [
      title,
      renderProgressBar(topLanguages, barTop),
      ...topLanguages.map((lang, index) => renderLanguageItem(lang, index, gridTop)),
    ].join(""),
  );
}
