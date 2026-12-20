import { cx } from "../../lib/cx";

// A strip of 48×16 arches in the colour of the section it leads into (design 1.5), for the top
// edge of an ivory or kumkum section that follows a noir one. It carries that section's surface
// class, so the colour and the grain match; a CSS mask cuts the arches (.arch-row in index.css).
// The parent section must be position: relative.

const SURFACE = {
  ivory: "surface-ivory",
  kumkum: "surface-kumkum",
  noir: "surface-noir",
} as const;

export function ArchRow({ surface, className }: { surface: keyof typeof SURFACE; className?: string }) {
  return <div aria-hidden="true" className={cx("arch-row", SURFACE[surface], className)} />;
}
