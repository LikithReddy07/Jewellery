import { cx } from "../../lib/cx";

/**
 * The static grain tile as its own layer (design 1.6), for grounds that aren't a surface class,
 * such as an occasion theme's gradient. Decorative and never animated. The parent must be
 * position: relative.
 */
export function Grain({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return <span aria-hidden="true" className={cx("grain", tone === "dark" ? "grain-dark" : "grain-light", className)} />;
}
