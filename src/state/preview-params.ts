/**
 * DEV-only preview parameters (design 3.5). Parsed by src/dev/preview.ts, which is reached only
 * through `import.meta.env.DEV ? import(...) : null`. In production this is always null.
 * Only the type lives here, so nothing outside src/dev/ imports dev code.
 */
export interface PreviewParams {
  /** Force calm or full motion. */
  motion: "reduce" | "full" | null;
  /** false hides the DEV pill (screenshots). */
  panel: boolean;
  /** "template" renders only OgTemplate at 1200×630. */
  og: "template" | null;
  /** A real YYYY-MM-DD date that clock.ts treats as today (date defaults and validation). */
  today: string | null;
  /** "open" opens the bag drawer on load, without pushing history. */
  drawer: "open" | null;
  /** "sweep" forces the touch auto-sweep of the hero lamp on a laptop. */
  lamp: "sweep" | null;
  /** "param=value" entries that were ignored, listed in the DEV pill. */
  invalid: string[];
}
