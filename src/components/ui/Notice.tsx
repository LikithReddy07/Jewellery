import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import { IconWarning } from "./icons";

/**
 * An inline notice (design 2.3, 6.8): a dropped filter, a shared link with missing pieces. Text plus
 * an icon, never colour alone. `live` makes it a polite status message when it appears.
 */
export function Notice({ tone = "light", live = false, className, children }: { tone?: "light" | "dark"; live?: boolean; className?: string; children: ReactNode }) {
  return (
    <div role={live ? "status" : undefined} className={cx("notice", tone === "dark" ? "notice-dark" : "notice-light", className)}>
      <IconWarning size={20} className="mt-px shrink-0" />
      <p className="t-small">{children}</p>
    </div>
  );
}
