import { cx } from "../../lib/cx";

// Button looks (design 1.8). Shared by <Button>, <ButtonLink> and external links styled as
// buttons, so every call site gets the same pill, label style and pressed state. The classes live
// in index.css (.btn and friends).

export type ButtonVariant = "primary" | "secondary";
/** The ground the button sits on: dark (noir, kumkum, themes) or light (ivory, sandal). */
export type ButtonSurface = "dark" | "light";

const LOOK: Record<ButtonVariant, Record<ButtonSurface, string>> = {
  primary: { dark: "btn-gold", light: "btn-noir" },
  secondary: { dark: "btn-outline-dark", light: "btn-outline-light" },
};

export interface ButtonStyle {
  variant?: ButtonVariant;
  surface?: ButtonSurface;
  /** Full width (phone footers, sheets). */
  block?: boolean;
  className?: string;
}

export function buttonClass({ variant = "primary", surface = "dark", block = false, className }: ButtonStyle = {}): string {
  return cx("btn", LOOK[variant][surface], block && "w-full", className);
}
