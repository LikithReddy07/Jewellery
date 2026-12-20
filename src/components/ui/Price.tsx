import { cx } from "../../lib/cx";
import { formatINR, groupINR } from "../../lib/money";

/**
 * A rupee amount with Indian grouping (design 6.5). In sans text the ₹ renders natively. Bodoni
 * Moda has no ₹ glyph, so `display` sets it in the sans at 0.56em, raised (design 1.4 rupee rule).
 */
export function Price({ amount, display = false, className }: { amount: number; display?: boolean; className?: string }) {
  if (!display) return <span className={cx("tabular-nums", className)}>{formatINR(amount)}</span>;
  return (
    <span className={cx("tabular-nums", className)}>
      <span className="rupee">₹</span>
      {groupINR(amount)}
    </span>
  );
}
