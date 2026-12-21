import type { Theme } from "../../config/content.types";
import { cx } from "../../lib/cx";
import { THEME_CLASS } from "../../lib/themes";

// A strip of 48×16 arches in the colour of the section it leads into (design 1.5), for the top
// edge of an ivory or kumkum section that follows a noir one. It carries that section's surface
// class, so the colour and the grain match; a CSS mask cuts the arches (.arch-row in index.css).
// For an occasion theme it takes the theme's top colour, where that section's gradient starts.
// The parent section must be position: relative.

const SURFACE = {
  ivory: "surface-ivory",
  kumkum: "surface-kumkum",
  noir: "surface-noir",
} as const;

export type ArchRowSurface = keyof typeof SURFACE;

export function ArchRow({ surface = "ivory", theme, className }: { surface?: ArchRowSurface; theme?: Theme; className?: string }) {
  const ground = theme ? cx("theme-edge", THEME_CLASS[theme]) : SURFACE[surface];
  return <div aria-hidden="true" className={cx("arch-row", ground, className)} />;
}
