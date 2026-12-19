import { renderSvg } from "takumi-js";
import type { JSXNode, FC } from "hono/jsx";
import type { FontData } from "./font-loader";

/**
 * Options for SVG generation using Takumi
 */
export interface SVGOptions {
  width: number;
  height: number;
  fonts: FontData | FontData[];
}

/**
 * Generate SVG from a Hono JSX component using Takumi
 *
 * Takumi draws text as glyph outlines (<path>), so the image looks the same
 * whatever fonts the viewer has, as it did with Satori.
 *
 * @param component JSX component to render as SVG (JSXNode or FC return value)
 * @param options SVG generation options
 * @returns SVG string
 */
export async function generateSVG(
  component: JSXNode | ReturnType<FC>,
  options: SVGOptions,
): Promise<string> {
  const { width, height, fonts } = options;

  try {
    return await renderSvg(toTakumiInput(component), {
      width,
      height,
      fonts: Array.isArray(fonts) ? fonts : [fonts],
      // Cards contain no emoji; never fetch emoji images from the network.
      emoji: false,
    });
  } catch (error) {
    console.error("Failed to generate SVG:", error);
    throw new Error("SVG generation failed", { cause: error });
  }
}

/**
 * Takumi reads Hono JSX as the HTML that Hono renders it to.
 */
function toTakumiInput(node: JSXNode | ReturnType<FC>): Parameters<typeof renderSvg>[0] {
  return node;
}
