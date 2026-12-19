import { vi } from "vitest";

export function validateSvgString(svg: string): boolean {
  return svg.startsWith("<svg") && svg.endsWith("</svg>");
}

export function extractSvgContent(svg: string): {
  width?: string;
  height?: string;
  viewBox?: string;
} {
  const widthMatch = svg.match(/width="(\d+)"/);
  const heightMatch = svg.match(/height="(\d+)"/);
  const viewBoxMatch = svg.match(/viewBox="([^"]+)"/);

  return {
    width: widthMatch?.[1],
    height: heightMatch?.[1],
    viewBox: viewBoxMatch?.[1],
  };
}

export const mockFontArrayBuffer = new ArrayBuffer(8);

export function setupFetchMock() {
  globalThis.fetch = vi.fn().mockResolvedValue(new Response(mockFontArrayBuffer));
}
