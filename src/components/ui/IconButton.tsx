import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "../../lib/cx";

// 44px round icon buttons (design 1.8, 1.7 touch). The label is the accessible name; the icon is
// decorative. Tones: on a photo (noir glass), on ivory, and on dark surfaces.

const TONE = {
  photo: "icon-btn-photo",
  light: "icon-btn-light",
  dark: "icon-btn-dark",
} as const;

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children"> {
  label: string;
  tone?: keyof typeof TONE;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = "dark", className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} aria-label={label} className={cx("icon-btn", TONE[tone], className)} {...rest}>
      {children}
    </button>
  );
});
