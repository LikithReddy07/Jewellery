import { GOLD_BEAD_ID, GOLD_GRADIENT_ID } from "./tone";

/**
 * The shared gradients every gold motif references (design 1.2), defined once at the app root.
 * Hidden with zero size, never display: none, because some browsers stop resolving gradient
 * references inside an SVG that isn't rendered.
 */
export function GoldDefs() {
  return (
    <svg aria-hidden="true" focusable="false" className="absolute h-0 w-0 overflow-hidden">
      <defs>
        {/* --gold-metal at about 100deg: dark edges, a bright band just past the middle. */}
        <linearGradient id={GOLD_GRADIENT_ID} x1="0" y1="0.41" x2="1" y2="0.59">
          <stop offset="0" stopColor="#7A5A22" />
          <stop offset="0.35" stopColor="#C9A14A" />
          <stop offset="0.5" stopColor="#F3DE9A" />
          <stop offset="0.72" stopColor="#B8893B" />
          <stop offset="1" stopColor="#7A5A22" />
        </linearGradient>
        <radialGradient id={GOLD_BEAD_ID} cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#F3DE9A" />
          <stop offset="0.55" stopColor="#C9A14A" />
          <stop offset="1" stopColor="#7A5A22" />
        </radialGradient>
      </defs>
    </svg>
  );
}
