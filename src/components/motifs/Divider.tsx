import { cx } from "../../lib/cx";
import { KasuCoin } from "./KasuCoin";
import { Mango } from "./Mango";

/** Hairline, a small centre motif, hairline (design 1.5). Between page blocks. */
export function Divider({ motif = "mango", tone = "ink", className }: { motif?: "mango" | "coin"; tone?: "gold" | "ink"; className?: string }) {
  const hairline = tone === "ink" ? "hairline-ink" : "hairline-gold";
  return (
    <div aria-hidden="true" className={cx("flex items-center gap-s4", className)}>
      <span className={cx(hairline, "flex-1")} />
      {motif === "mango" ? <Mango size={18} tone={tone} /> : <KasuCoin size={18} tone={tone} />}
      <span className={cx(hairline, "flex-1")} />
    </div>
  );
}
