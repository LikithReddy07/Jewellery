import { useEffect, useRef } from "react";
import { m } from "framer-motion";
import { cx } from "../../lib/cx";
import { useCalmMotion } from "../../lib/motion";

/**
 * The bag and saved counts on the header and tab bar (design 7.2 moment 6): an m.span keyed by the
 * count, so each change remounts it and it bumps (scale 1 → 1.35 → 1 over 360ms). Not on first
 * render, and a fade in calm mode. Decorative: the link's accessible name carries the count.
 * The bag's is gold with noir figures; the saved one is ruby with ivory figures (1.3, 5.98:1).
 */
export function CountBadge({ count, tone = "gold", className }: { count: number; tone?: "gold" | "ruby"; className?: string }) {
  const calm = useCalmMotion();
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  if (count <= 0) return null;
  const bump = mounted.current;
  return (
    <m.span
      key={count}
      aria-hidden="true"
      className={cx("count-badge", tone === "ruby" && "count-badge-ruby", className)}
      initial={bump ? (calm ? { opacity: 0.3 } : { scale: 1 }) : false}
      animate={calm ? { opacity: 1 } : { scale: [1, 1.35, 1] }}
      transition={{ duration: calm ? 0.2 : 0.36 }}
    >
      {count}
    </m.span>
  );
}
