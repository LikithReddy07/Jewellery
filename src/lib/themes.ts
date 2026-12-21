import type { Accent, Theme } from "../config/content.types.ts";

// Class names for the occasion themes and collection accents (design 1.2). The colours live in
// index.css; these maps spell every class out in full, so Tailwind's content scan keeps them.

/** Sets --theme-from, --theme-to and --accent. Combine with .theme-ground to paint the gradient. */
export const THEME_CLASS: Record<Theme, string> = {
  kumkum: "theme-kumkum",
  rani: "theme-rani",
  haldi: "theme-haldi",
  peacock: "theme-peacock",
  mehendi: "theme-mehendi",
  night: "theme-night",
  lotus: "theme-lotus",
};

/** Sets --glow, the collection's accent for the glow behind its cover (at most 22% opacity). */
export const ACCENT_CLASS: Record<Accent, string> = {
  ruby: "accent-ruby",
  emerald: "accent-emerald",
  pearl: "accent-pearl",
  gold: "accent-gold",
  rani: "accent-rani",
  peacock: "accent-peacock",
};
