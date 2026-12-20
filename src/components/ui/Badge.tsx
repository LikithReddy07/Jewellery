import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

// Badges (design 1.8): the label style in a 999px pill. Over photos, noir glass with gold-3 text;
// booked out, ruby with ivory text; on ivory, ruby text on a ruby hairline.

const TONE = {
  photo: "badge-photo",
  bookedOut: "badge-booked",
  ivory: "badge-ivory",
} as const;

export function Badge({ tone = "photo", className, children }: { tone?: keyof typeof TONE; className?: string; children: ReactNode }) {
  return <span className={cx("badge", TONE[tone], className)}>{children}</span>;
}
