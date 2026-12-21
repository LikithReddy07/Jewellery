import { useEffect, useState } from "react";

// Media queries the components share (design 1.7). The `fine` screen in tailwind.config.js is the
// same query as FINE, so CSS and JS agree on what a pointer device is.

export const LAPTOP = "(min-width: 1024px)";
export const TABLET_UP = "(min-width: 768px)";
export const FINE = "(hover: hover) and (pointer: fine)";
/**
 * Pointer effects (the lamp following the cursor, the cursor ring, magnetic buttons, the loupe)
 * need both a laptop width and a fine pointer (review finding 26), so a narrow desktop window or a
 * touch laptop never gets them.
 */
export const POINTER_FX = `${LAPTOP} and ${FINE}`;

function query(q: string): MediaQueryList | null {
  try {
    return window.matchMedia(q);
  } catch {
    return null; // no matchMedia in this WebView
  }
}

/** Live match state for a media query; false where matchMedia is missing (design 3.4). */
export function useMediaQuery(q: string): boolean {
  const [matches, setMatches] = useState(() => query(q)?.matches ?? false);
  useEffect(() => {
    const mq = query(q);
    if (!mq) return undefined;
    const update = () => setMatches(mq.matches);
    update();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    // Safari before 14 only has the older listener API.
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, [q]);
  return matches;
}

/** The current match state outside React, for event handlers. */
export function matchesNow(q: string): boolean {
  return query(q)?.matches ?? false;
}
