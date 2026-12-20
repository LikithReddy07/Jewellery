// How a motif is painted (design 1.5): gold metal on dark surfaces, the deepest metal stop on light
// ones, and the theme accent (currentColor) on occasion themes.

export type MotifTone = "gold" | "ink" | "accent";

export interface MotifProps {
  /** Rendered width in px. */
  size?: number;
  className?: string;
  tone?: MotifTone;
}

export const GOLD_GRADIENT_ID = "kn-gold";
export const GOLD_BEAD_ID = "kn-gold-bead";

export function strokeFor(tone: MotifTone): { stroke: string; strokeOpacity?: number } {
  if (tone === "gold") return { stroke: `url(#${GOLD_GRADIENT_ID})` };
  if (tone === "ink") return { stroke: "#7A5A22", strokeOpacity: 0.85 };
  return { stroke: "currentColor" };
}

/** Dots are the only filled shapes. In gold they are small beads lit from the top left. */
export function dotFillFor(tone: MotifTone): { fill: string; fillOpacity?: number } {
  if (tone === "gold") return { fill: `url(#${GOLD_BEAD_ID})` };
  if (tone === "ink") return { fill: "#7A5A22", fillOpacity: 0.85 };
  return { fill: "currentColor" };
}

/** 1px under 120px rendered size, 1.25px from there up. With non-scaling strokes this is screen px. */
export function strokeWidthFor(size: number | undefined): number {
  return size !== undefined && size < 120 ? 1 : 1.25;
}

/** Props every motif SVG shares: decorative, never focusable. */
export const decorative = { "aria-hidden": true, focusable: "false" } as const;
