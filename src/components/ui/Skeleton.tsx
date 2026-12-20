import { cx } from "../../lib/cx";

/**
 * A loading block (design 7.3): sandal-2 on ivory, noir-3 on dark, with a sheen band that crosses
 * it every 1.4s, static in calm mode. Size and shape come from className, so a skeleton can match
 * the final layout exactly.
 */
export function Skeleton({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return <span aria-hidden="true" className={cx("skeleton", tone === "dark" ? "skeleton-dark" : "skeleton-light", className)} />;
}
