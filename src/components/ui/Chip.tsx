import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../../lib/cx";
import { IconCheck } from "./icons";
import { PageLink } from "./PageLink";

// Chips (design 1.8): 999px pills, 44px tall on touch and 36px on fine pointers.
// - light: ivory and sandal grounds; selected is an ink fill with ivory text.
// - dark (review finding 32): noir and kumkum grounds, where an ink border would vanish (1.08:1).
//   A 1px gold-3 border at 40% with ivory text; selected is a gold-3 fill with noir text.
// - theme: occasion themes; the border and the selected fill use the theme's accent, which the
//   section sets as --accent.

export type ChipTone = "light" | "dark" | "theme";

const TONE: Record<ChipTone, string> = {
  light: "chip-light",
  dark: "chip-dark",
  theme: "chip-theme",
};

interface ChipButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  tone?: ChipTone;
  selected?: boolean;
  /** The facet count, shown after the label. */
  count?: number;
  children: ReactNode;
}

/** A toggle chip (filters). aria-pressed carries the state. */
export function Chip({ tone = "light", selected = false, count, className, children, type = "button", ...rest }: ChipButtonProps) {
  return (
    <button type={type} aria-pressed={selected} data-selected={selected || undefined} className={cx("chip", TONE[tone], className)} {...rest}>
      {selected && <IconCheck size={16} className="-ml-1 shrink-0" />}
      <span>{children}</span>
      {count !== undefined && <span className="chip-count">{count}</span>}
    </button>
  );
}

/** A chip that is a link (occasion chips on piece and look pages). */
export function ChipLink({ tone = "light", to, className, children }: { tone?: ChipTone; to: string; className?: string; children: ReactNode }) {
  return (
    <PageLink to={to} className={cx("chip", TONE[tone], className)}>
      {children}
    </PageLink>
  );
}
